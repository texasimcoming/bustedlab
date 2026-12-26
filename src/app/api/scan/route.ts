import { NextRequest, NextResponse } from "next/server";
import { scanProduct, scanProductUrl, buildShippingNote, readAsked, type ScanResult } from "@/lib/scan";
import { proxyImagePath, resignProxyPath } from "@/lib/image-proxy";
import {
  freeScansRemaining,
  getTotalScans,
  getTotalSavingsExposed,
  getHourlyScans,
  isPaidUser,
  getSessionEmail,
  hashIdentifier,
  FREE_SCANS_PER_DAY,
  PAID_DAILY_SCAN_CEILING,
  getPaidScansToday,
  getCachedScan,
  fingerprintUrl,
  fingerprintImage,
  getMaxMarkup,
  getBustedRate,
  MARKUP_FLOOR,
  recordScan,
  newScanId, keepAnswerRef,
} from "@/lib/redis";
import { after } from "next/server";
import { recordScanCost, recordScanFailure, scanCostFacts, type FailureReason } from "@/lib/analytics";
import { countCompletedScan } from "@/lib/scan-counters";
import { awaitFlight, endFlight, settleFreeSlot, startFlight, takeFreeSlot, type FreeSlot } from "@/lib/free-fund";
import { withAffiliateLink } from "@/lib/affiliate";
import { remarkFor } from "@/lib/remark-memory";
import { isEvaluationRequest, logEvaluationUse } from "@/lib/eval-log";
import { isTrafficSource } from "@/lib/source";
import { summarizeTrace, type ScanTrace, type TraceStep } from "@/lib/scan-trace";
import { liveEventOf } from "@/lib/live-events";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import crypto from "crypto";

// The engine budgets itself 85 seconds (SCAN_BUDGET_MS in scan.ts): both
// models think on every call, so extraction, Lens and the verification gate
// take longer than they did with thinking off. This leaves room above that
// for the call still in flight when the budget runs out. With Fluid compute
// (the default for projects created since April 2025) Vercel allows up to
// 300s on Hobby and 800s on Pro; the product must be on Pro anyway, since
// Hobby is for non-commercial use. If scans time out in production, compare
// /api/diagnose's per-call latencies with the budgets in scan.ts first.
export const maxDuration = 120;

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;

// ════════════════════════════════════════════════════════════════
// Burst limit, applied to EVERY caller including signed-in paid ones.
//
// The daily cap protects the month's budget. This protects the next sixty
// seconds: a single script pointed at this endpoint can otherwise issue
// thousands of scans before any daily counter reacts, and each uncached scan
// spends real money across four paid APIs. Paid access is a licence to scan
// as much as a person can scan, not as fast as a machine can loop, and a
// leaked session cookie should not be able to run up a bill.
//
// A limiter that cannot reach Redis fails open: a Redis outage must degrade
// to "no burst protection", never to "nobody can scan".
//
// Two limits, for the same reason the free allowance is per browser: many
// people can share one IP address. Each browser gets SCAN_BURST_PER_MINUTE;
// each address gets five times that, which a crowd behind one carrier
// address does not reach and which still stops a script inventing a new
// cookie for every request.
// ════════════════════════════════════════════════════════════════
const BURST_LIMIT = Number(process.env.SCAN_BURST_PER_MINUTE || 12);
const ADDRESS_BURST_LIMIT = BURST_LIMIT * 5;

const limiters = new Map<string, Ratelimit | null>();
function getLimiter(prefix: string, perMinute: number): Ratelimit | null {
  if (limiters.has(prefix)) return limiters.get(prefix)!;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const limiter = url && token
    ? new Ratelimit({
        redis: new Redis({ url, token }),
        limiter: Ratelimit.slidingWindow(perMinute, "60 s"),
        prefix,
        analytics: false,
      })
    : null;
  limiters.set(prefix, limiter);
  return limiter;
}

async function underLimit(limiter: Ratelimit | null, identifier: string): Promise<boolean> {
  if (!limiter) return true;
  try {
    return (await limiter.limit(identifier)).success;
  } catch {
    return true;
  }
}

async function withinBurstLimit(ip: string, browserId: string | null): Promise<boolean> {
  // Hashed, like every other limit: the limiter writes what it is given into its keys.
  const [browser, address] = await Promise.all([
    underLimit(getLimiter("scan:burst", BURST_LIMIT), hashIdentifier(browserId ? `browser:${browserId}` : ip)),
    underLimit(getLimiter("scan:burst-ip", ADDRESS_BURST_LIMIT), hashIdentifier(ip)),
  ]);
  return browser && address;
}

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

// Browser fingerprint from cookie. Persists across the IP changes that are
// normal on mobile networks, which is the hole a pure IP limit leaves open.
async function getBrowserId(req: NextRequest): Promise<string | null> {
  const value = req.cookies.get("bl_bid")?.value || "";
  // Only the shape this route issues. Anything else is treated as no cookie,
  // which falls back to the strict per-address allowance.
  return /^[0-9a-f]{32}$/.test(value) ? value : null;
}

function newBrowserId(): string {
  return crypto.randomBytes(16).toString("hex");
}

// ════════════════════════════════════════════════════════════════
// Access resolution.
//
// The bl_session cookie holds a random SESSION TOKEN, not an email — that
// is what /api/auth writes into it. The previous version of this route
// passed the cookie value straight to isPaidUser(), which looked up the key
// `paid:<random hex>`, which never exists. The effect was that every
// customer who paid $4.99 was still treated as an anonymous free user and
// throttled to two scans a day. The token has to be exchanged for the email
// first, which is what getSessionEmail does.
// ════════════════════════════════════════════════════════════════
async function paidScansRemaining(email: string | null): Promise<number> {
  if (!email) return PAID_DAILY_SCAN_CEILING;
  try {
    return Math.max(0, PAID_DAILY_SCAN_CEILING - (await getPaidScansToday(email)));
  } catch {
    // Fail open, like every other limit on this route: a Redis outage must
    // not lock out a paying customer. The dollar budget in model-budget.ts
    // is the backstop that does not depend on this database.
    return PAID_DAILY_SCAN_CEILING;
  }
}

async function resolveAccess(req: NextRequest): Promise<{ email: string | null; isPaid: boolean }> {
  const sessionToken = req.cookies.get("bl_session")?.value;
  if (!sessionToken) return { email: null, isPaid: false };
  try {
    const email = await getSessionEmail(sessionToken);
    if (!email) return { email: null, isPaid: false };
    return { email, isPaid: await isPaidUser(email) };
  } catch {
    return { email: null, isPaid: false };
  }
}


// GET — free-tier state plus the real public counters behind the landing page
export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const existingBrowserId = await getBrowserId(req);
  // A first visit has no browser id yet; this response issues it. The
  // allowance shown must be the one that new browser will have, not the
  // cookieless per-address rule, or the first page anyone behind a busy
  // shared address sees says their free scans are already spent.
  const issuedBrowserId = existingBrowserId ? null : newBrowserId();
  const browserId = existingBrowserId ?? issuedBrowserId;
  const { email, isPaid } = await resolveAccess(req);

  const withBrowserCookie = (res: NextResponse) => {
    // Issued on the first page load rather than on the first scan, so the
    // limit is already anchored to a browser before any API spend happens.
    if (issuedBrowserId) {
      res.cookies.set("bl_bid", issuedBrowserId, {
        maxAge: 60 * 60 * 24 * 30,
        httpOnly: true,
        sameSite: "lax",
        secure: true,
        path: "/",
      });
    }
    return res;
  };

  // Each counter resolves independently. A single Promise.all meant one slow
  // or failing key took the whole payload down to zeros, which the landing
  // page renders as INDEXING across every tile: a transient Redis blip made
  // the site look like it had never been used.
  const settle = async <T,>(fn: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await fn();
    } catch {
      return fallback;
    }
  };

  const [totalScans, totalSavings, hourlyScans, maxMarkup, bustedRate, remaining] = await Promise.all([
    settle(getTotalScans, 0),
    settle(getTotalSavingsExposed, 0),
    settle(getHourlyScans, 0),
    // Never zero: the floor is the markup on the reference card rendered on
    // the same page, so the stat is always something a visitor can check.
    settle(getMaxMarkup, MARKUP_FLOOR),
    settle(getBustedRate, { total: 0, busted: 0 }),
    // For a paid account this is the fair-use headroom rather than the free
    // allowance. The landing page only renders it for non-paid visitors, so
    // it never reads as a limit on the unlimited tier; it is here so support
    // can answer "what does the server think this account has done today".
    settle(
      () => (isPaid ? paidScansRemaining(email) : freeScansRemaining(ip, browserId)),
      isPaid ? PAID_DAILY_SCAN_CEILING : FREE_SCANS_PER_DAY
    ),
  ]);

  return withBrowserCookie(NextResponse.json({
    isPaid,
    remaining,
    totalScans,
    totalSavings,
    hourlyScans,
    maxMarkup,
    verdictsRecorded: bustedRate.total,
    bustedRecorded: bustedRate.busted,
  }));
}

// ════════════════════════════════════════════════════════════════
// "This scan could not be completed" is its own answer, not a "no match".
//
// When a provider failed and the engine could not establish what the photo
// shows (see scan-trace.ts), the person is told to try again, and nothing
// about the attempt sticks: it does not use one of their free scans or count
// against fair use, it is not cached (a cached failure would answer their
// retry with the same failure for a day), and it never reaches the ledger.
// It IS counted, as scan_failed with the failing layer as its reason, so a
// provider outage shows up on the dashboard as what it is.
//
// 502 because the failure is upstream of this server. The browser does not
// report scan_failed for it again; the server already counted it.
// ════════════════════════════════════════════════════════════════
const INCOMPLETE_MESSAGE = "That scan could not be completed on our side. It did not use a free scan. Try again.";

async function incompleteScan(
  reason: FailureReason, layers: string[], issueBrowserId: boolean, extra: Record<string, unknown> = {}, counted = true
): Promise<NextResponse> {
  if (counted) await recordScanFailure(reason, layers);
  const response = NextResponse.json(
    { error: "scan_incomplete", reason, message: INCOMPLETE_MESSAGE, ...extra },
    { status: 502, headers: { "Cache-Control": "no-store" } }
  );
  if (issueBrowserId) {
    response.cookies.set("bl_bid", newBrowserId(), BROWSER_COOKIE);
  }
  return response;
}

// ════════════════════════════════════════════════════════════════
// THE OPERATOR EVALUATION PATH. A scan sent with the operator token and
// `x-bustedlab-eval: 1` is the same scan with three differences:
//   - the FREE allowance (per browser and per address) is neither checked
//     nor counted, because a labelled evaluation is many scans from one
//     machine;
//   - it never reaches public data: no ledger record (so no permanent page,
//     board entry, toast or "What we catch" record), no lifetime or hourly
//     scan counter, no verdict stats, no result cache entry a visitor could
//     be served, and no funnel event in /api/stats;
//   - the response carries the scan's full trace (every model call with its
//     tokens, cache reads and cost, every paid search, every gate decision,
//     time per layer).
// The burst limit, the global daily cap on uncached free scans and the
// counter behind it, and the model spend governor all apply exactly as they
// do to anyone else: an evaluation scan spends the same money. Every use is
// logged; see eval-log.ts. A browser never sends the token, so this never
// changes what a visitor gets. Records written before this rule are removed
// by POST /api/eval/purge.
// ════════════════════════════════════════════════════════════════

// ════════════════════════════════════════════════════════════════
// THE LIVE SCAN. A browser that asks for application/x-ndjson watches the
// scan as it happens: one JSON line per event (src/lib/live-events.ts), then
// one last line, {"t":"done","status":..,"body":..}, holding exactly what
// the plain request would have answered.
//
// Nothing about the scan differs: the same handler runs, with the same
// limits, counters, cache and ledger write. The stream only opens once the
// engine reports its first step, so every refusal (paywall, burst limit, bad
// upload) and every answer served from the cache is still an ordinary
// response with its own status code, and a client that does not ask for the
// stream gets what it always got.
// ════════════════════════════════════════════════════════════════
const LIVE_TYPE = "application/x-ndjson";

export async function POST(req: NextRequest) {
  if (!(req.headers.get("accept") || "").includes(LIVE_TYPE) || isEvaluationRequest(req)) return runScanRequest(req);

  const encoder = new TextEncoder();
  let controller: ReadableStreamDefaultController<Uint8Array> | null = null;
  let open = true;
  const stream = new ReadableStream<Uint8Array>({
    start(c) { controller = c; },
    // The visitor left. The scan finishes on its own (see after() below).
    cancel() { open = false; },
  });
  const send = (line: unknown) => {
    if (!open) return;
    try {
      controller?.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
    } catch {
      open = false;
    }
  };

  let begun!: () => void;
  const firstEvent = new Promise<"live">(resolve => { begun = () => resolve("live"); });
  const answer = runScanRequest(req, step => {
    const event = liveEventOf(step, proxyImagePath);
    if (!event) return;
    send(event);
    begun();
  });
  const first = await Promise.race([firstEvent, answer]);
  if (first !== "live") return first;

  const headers = new Headers({
    "Content-Type": `${LIVE_TYPE}; charset=utf-8`,
    // no-transform keeps any proxy from holding lines back to compress them.
    "Cache-Control": "no-store, no-transform",
    "X-Accel-Buffering": "no",
  });
  const response = new NextResponse(stream, { status: 200, headers });
  // The answer's own Set-Cookie arrives after these headers are gone, so a
  // browser without an id is given one here instead.
  if (!(await getBrowserId(req))) response.cookies.set("bl_bid", newBrowserId(), BROWSER_COOKIE);

  const done = answer
    .then(async res => send({ t: "done", status: res.status, body: await res.json().catch(() => null) }))
    .catch(() => send({ t: "done", status: 502, body: { error: "scan_incomplete", message: INCOMPLETE_MESSAGE } }))
    .finally(() => {
      if (!open) return;
      open = false;
      try { controller?.close(); } catch { /* already closed by the reader */ }
    });
  // Keeps the function alive until the scan has ended even if the visitor
  // leaves, so its counters, its ledger entry and the deletion of the
  // photo's temporary copy all happen.
  after(() => done);
  return response;
}

const BROWSER_COOKIE = { maxAge: 60 * 60 * 24 * 30, httpOnly: true, sameSite: "lax", secure: true, path: "/" } as const;

// POST — run scan
async function runScanRequest(req: NextRequest, onStep?: (step: TraceStep) => void): Promise<NextResponse> {
  const started = Date.now();
  const ip = getClientIp(req);
  const { email, isPaid } = await resolveAccess(req);
  const browserId = await getBrowserId(req);
  const evaluation = isEvaluationRequest(req);

  if (!(await withinBurstLimit(ip, browserId))) {
    return NextResponse.json(
      { error: "rate_limited" },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }

  if (evaluation) {
    // No free-allowance check: see THE OPERATOR EVALUATION PATH above.
  } else if (!isPaid) {
    try {
      const remaining = await freeScansRemaining(ip, browserId);
      if (remaining <= 0) {
        return NextResponse.json({ error: "scan_limit_reached" }, { status: 429 });
      }
    } catch { /* Redis unreachable: fail open rather than block a real user */ }
  } else if (await paidScansRemaining(email) <= 0) {
    // Fair use on the unlimited tier. A DISTINCT error code, because the
    // client shows a paywall for every other 429 on this route, and putting
    // a purchase prompt in front of someone who has already paid is the
    // worst possible reading of a limit. See PAID_DAILY_SCAN_CEILING.
    return NextResponse.json(
      { error: "fair_use_ceiling", ceiling: PAID_DAILY_SCAN_CEILING },
      { status: 429, headers: { "Retry-After": "3600" } }
    );
  }

  let slot: FreeSlot | null = null;
  // The scan other people may be waiting on, while this request runs it.
  let flight: string | null = null;
  try {
    const contentType = req.headers.get("content-type") || "";
    let result: ScanResult;
    let cacheKey: string | null = null;
    let servedFromCache = false;
    const country = req.headers.get("x-vercel-ip-country") || "us";

    // ── Resolve the input and its cache fingerprint ──
    let runScan: () => Promise<ScanResult>;
    let trace: ScanTrace | null = null;
    // Every scan's trace is kept: an evaluation scan returns it, and a
    // visitor's uncached scan is counted from it (what it cost, and the Lens
    // escalation; see recordScanCost in analytics.ts).
    const hooks = { onTrace: (t: ScanTrace) => { trace = t; }, onStep };
    let scannedIntent: string | undefined;

    if (contentType.includes("application/json")) {
      const { url, intent } = await req.json();
      if (!url || typeof url !== "string") {
        return NextResponse.json({ error: "URL required" }, { status: 400 });
      }
      const parsedIntent: "verdict" | "finder" | undefined = intent === "finder" ? "finder" : intent === "verdict" ? "verdict" : undefined;
      cacheKey = fingerprintUrl(url) + (parsedIntent ? `:${parsedIntent}` : "");
      scannedIntent = parsedIntent;
      runScan = () => scanProductUrl(url, country, parsedIntent, hooks);
    } else {
      const formData = await req.formData();
      const imageFile = formData.get("image") as File | null;
      if (!imageFile) return NextResponse.json({ error: "Image required" }, { status: 400 });
      if (imageFile.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json({ error: "image_too_large" }, { status: 413 });
      }
      const rawIntent = formData.get("intent");
      const parsedIntent: "verdict" | "finder" | undefined = rawIntent === "finder" ? "finder" : rawIntent === "verdict" ? "verdict" : undefined;
      const bytes = Buffer.from(await imageFile.arrayBuffer());
      const asked = readAsked(formData.get("asked"), formData.get("askedCurrency"));
      cacheKey = fingerprintImage(bytes) + (parsedIntent ? `:${parsedIntent}` : "") + (asked ? `:${asked.amount}${asked.currency}` : "");
      const base64 = bytes.toString("base64");
      const mimeType = imageFile.type || "image/jpeg";
      scannedIntent = parsedIntent;
      runScan = () => scanProduct(base64, mimeType, country, parsedIntent, hooks, asked);
    }

    // ── Cache read. This is the layer that makes a viral moment survivable:
    //    the same product, or the same screenshot re-shared through a
    //    comment section, resolves to one cache entry and costs the API
    //    nothing on every hit after the first. ──
    const read = async () => (cacheKey ? await getCachedScan<ScanResult>(cacheKey).catch(() => null) : null);
    let cached = await read();
    // Somebody may be scanning this very thing right now (ONE SCAN FOR
    // EVERYONE WHO ASKS AT ONCE, free-fund.ts). An evaluation scan keeps no
    // answer for others, so nobody waits for one and it waits for nobody.
    if (!cached && cacheKey && !evaluation) {
      if (await startFlight(cacheKey)) flight = cacheKey;
      else cached = await awaitFlight(cacheKey, read);
    }

    if (cached) {
      servedFromCache = true;
      // The shipping disclosure depends on where THIS requester is, so it is
      // recomputed rather than served from another country's cache entry.
      // The proxied image path is re-signed for the same reason ledger
      // records are: an entry written before the current image-proxy secret
      // would otherwise come back with a signature the route now refuses.
      result = {
        ...cached,
        sourceProduct: {
          ...cached.sourceProduct,
          imageUrl: resignProxyPath(cached.sourceProduct?.imageUrl || ""),
        },
        ...(cached.evidence ? {
          evidence: { ...cached.evidence, rejected: cached.evidence.rejected.map(x => ({ ...x, img: resignProxyPath(x.img) })) },
        } : {}),
        shippingNote: buildShippingNote(cached.sourceProduct?.productUrl || "", country),
      };
    } else {
      // ── Who pays for this scan. Only uncached scans can reach the paid
      //    APIs, so only they take a place: one of the day's own, or one a
      //    sale has paid for (free-fund.ts). ──
      //
      //    It fails CLOSED for free scans. Every other limit on this route
      //    fails open when Redis cannot be reached, so that a storage blip
      //    never blocks a real visitor; this cap is what bounds the day's
      //    spend on free scans, and if it failed open too, an Upstash outage,
      //    or its free tier running out during a viral spike, would let free
      //    scans run uncapped until the Anthropic balance was gone. Paid
      //    scans are not affected (and are bounded by revenue and fair use);
      //    the hourly watchdog raises an alarm when Redis is unreachable.
      if (!isPaid) {
        try {
          slot = await takeFreeSlot();
        } catch (err) {
          console.error("[scan] free scan refused: the global daily cap could not be read, so free scans pause until Redis answers:", (err as Error)?.message || err);
        }
        if (!slot) {
          if (flight) await endFlight(flight);
          return NextResponse.json({ error: "high_demand" }, { status: 503 });
        }
      }
      try {
        result = await runScan();
      } finally {
        // The place is settled to what was spent, also when the scan failed:
        // an outage that burns money must reach the cap like anything else.
        const spent = trace as ScanTrace | null;
        if (slot) await settleFreeSlot(slot, spent ? summarizeTrace(spent).claudeUsd : null);
      }
      if (result.failure) {
        if (flight) await endFlight(flight);
        if (evaluation) {
          const summary = trace ? summarizeTrace(trace) : null;
          await logEvaluationUse("scan", {
            intent: scannedIntent || null, outcome: "incomplete", reason: result.failure.reason,
            ms: Date.now() - started, claudeUsd: summary?.claudeUsd ?? null, searches: summary?.searchesByProvider ?? null,
          });
          return incompleteScan(result.failure.reason, result.failure.layers, !browserId, {
            evaluation: { failure: result.failure, trace: summary },
          }, false);
        }
        // What the failed scan still cost. Awaited like the failure count
        // below it (one pipelined write; it never throws).
        const failedTrace = trace as ScanTrace | null;
        if (failedTrace) await recordScanCost(scanCostFacts(failedTrace, false));
        return incompleteScan(result.failure.reason, result.failure.layers, !browserId);
      }
    }

    // ══════════════════════════════════════════════════════════════
    // THE LEDGER WRITE.
    //
    // Every verified verdict becomes a permanent record before the response
    // leaves. This is the one write on this route that is not a counter, and
    // it is the reason the company has an asset rather than a website.
    //
    // It is awaited rather than deferred to after(), because the scan id is
    // returned in this response and the person can open /scan/<id> the
    // instant they see it. One pipelined round trip is a price worth paying
    // to guarantee the page they were just handed a link to actually exists.
    // ══════════════════════════════════════════════════════════════
    let scanId: string | null = null;
    // The card's line, chosen once and kept with the record, so the page
    // someone is sent says what the person who sent it saw.
    // What the scan proved, kept with the record so the argument can go on
    // from the server's own facts and never from what a browser sends back.
    const proof = { tie: result.evidence?.tie || undefined, samePhoto: result.evidence?.samePhoto, offers: result.offers };
    const from = req.headers.get("x-from");
    const spoken = result.mode === "VERDICT" ? result.analysis.verdict : "UNVERIFIED" as const;
    const remark = evaluation || result.mode === "UNRESOLVED" ? undefined : await remarkFor({
      verdict: spoken,
      retailPrice: result.analysis.retailEstimate, wholesalePrice: result.sourceProduct.price,
      savings: result.analysis.savings, markup: result.analysis.markup,
      productTitle: result.sourceProduct.title, platform: result.sourceProduct.platform,
      matchConfidence: result.matchConfidence, priceTyped: result.analysis.priceTyped,
      retailOriginal: result.analysis.retailOriginal, samePhoto: result.evidence?.samePhoto,
    }, String(started), {
      ...proof, verdict: spoken, title: result.sourceProduct.title, matchConfidence: result.matchConfidence,
      retailPrice: result.analysis.retailEstimate, wholesalePrice: result.sourceProduct.price,
      priceTyped: result.analysis.priceTyped, retailOriginal: result.analysis.retailOriginal,
    }, isTrafficSource(from) ? from : undefined);
    // Never for an evaluation scan: see THE OPERATOR EVALUATION PATH.
    if (!evaluation && result.mode === "VERDICT" && result.analysis.verdict !== "UNVERIFIED") {
      scanId = newScanId();
      const stored = await recordScan({
        id: scanId,
        ts: Date.now(),
        title: result.sourceProduct.title,
        category: result.category || "other",
        retailPrice: result.analysis.retailEstimate,
        wholesalePrice: result.sourceProduct.price,
        markup: result.analysis.markup,
        savings: result.analysis.savings,
        verdict: result.analysis.verdict as "HIGH_MARKUP" | "OVERPRICED" | "FAIR",
        confidence: result.analysis.confidence,
        matchConfidence: result.matchConfidence,
        platform: result.sourceProduct.platform,
        // The source listing, never the retail URL the person scanned.
        // See the note on the ledger in src/lib/redis.ts.
        sourceUrl: result.sourceProduct.productUrl,
        imageUrl: result.sourceProduct.imageUrl,
        productKey: cacheKey || "",
        cached: servedFromCache,
        ...(remark ? { remark } : {}),
        proof,
        ...(result.analysis.priceTyped ? { priceTyped: true } : {}),
        ...(result.analysis.retailOriginal ? { retailOriginal: result.analysis.retailOriginal } : {}),
      });
      // If the write failed, no permanent page exists, so no link is offered.
      // A share button pointing at a 404 is worse than no share button.
      if (!stored) scanId = null;
    }

    const summary = evaluation && trace ? summarizeTrace(trace) : null;
    if (evaluation) {
      await logEvaluationUse("scan", {
        intent: scannedIntent || null, outcome: result.mode, cached: servedFromCache, engineUsed: result.engineUsed,
        matchConfidence: result.matchConfidence, ms: Date.now() - started,
        claudeUsd: summary?.claudeUsd ?? 0, searches: summary?.searchesByProvider ?? {},
      });
    }

    // ── Counters. Deferred until after the response is sent: none of them
    //    affect what this person sees. See countCompletedScan. ──
    after(() => countCompletedScan({
      result, evaluation, isPaid, email, ip, browserId, servedFromCache, cacheKey, trace,
    }));
    // What "Wrong product? Tell us" reports against: the ledger id when the
    // verdict has one, otherwise a reference that remembers only which listing
    // this answer rested on, so a report teaches the engine something.
    const scanRef = scanId || newScanId();
    if (!scanId && !evaluation && result.sourceProduct.productUrl) {
      await keepAnswerRef(scanRef, { sourceUrl: result.sourceProduct.productUrl, productKey: cacheKey || "" });
    }
    const response = NextResponse.json({
      // The link to the cheaper listing is the only thing that can carry a
      // commission, and it is added only here, on a result already decided,
      // cached and recorded with the direct link. Off unless its settings
      // are there. See src/lib/affiliate.ts.
      ...withAffiliateLink(result),
      ...(remark ? { remark } : {}),
      scanId,
      scanRef,
      ...(evaluation ? { evaluation: { cached: servedFromCache, ms: Date.now() - started, trace: summary } } : {}),
    });
    if (!browserId) {
      response.cookies.set("bl_bid", newBrowserId(), BROWSER_COOKIE);
    }
    return response;
  } catch (err) {
    // An exception here is this server failing, not the product being
    // unfindable, so it gets the same answer as a provider failure.
    console.error("[scan] route error:", err);
    if (flight) await endFlight(flight);
    // An evaluation scan's failure is the runner's to report, not the
    // site's failure rate.
    return incompleteScan("engine", ["engine:route"], !browserId, {}, !evaluation);
  }
}

// PATCH — session check
export async function PATCH(req: NextRequest) {
  const { email, isPaid } = await resolveAccess(req);
  if (!email) return NextResponse.json({ authenticated: false });
  return NextResponse.json({ authenticated: true, email, paid: isPaid });
}
