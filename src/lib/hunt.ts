/**
 * THE HUNT: the machine goes looking by itself.
 *
 * A marketing machine needs something true to post every day, and before
 * anybody visits there are no scans to take it from. So it scans for itself.
 * One hunt picks a kind of product that sells through videos, finds ordinary
 * web shops selling it, reads the price each page states, compares that with
 * what the kind goes for across the market, and spends one real scan on the
 * shop page with the widest likely gap. The looking costs about three search
 * credits and no model call; only the scan costs what a scan costs.
 *
 * The scan is the same one a visitor gets, with the same guards. What it finds
 * goes into the ledger as a measurement, marked as ours, so it never counts
 * as a visitor's demand or moves a visitor counter. Verdicts against the price
 * become posts (campaign-store.ts).
 *
 * OFF until HUNTS_PER_DAY is set, because it spends money with nobody asking.
 * That number is the day's ceiling and it fails closed: if it cannot be
 * counted, nothing runs. A hunt never uses a free visitor's place.
 */
import { postFor } from "@/lib/campaign-store";
import type { Post } from "@/lib/campaign";
import { ledgerEntry, lineFacts, provenBy } from "@/lib/ledger-entry";
import { currentSpendMode, liftDailyBudget } from "@/lib/model-budget";
import { fingerprintUrl, getRedis, newScanId, recordScan, setCachedScan } from "@/lib/redis";
import { remarkFor } from "@/lib/remark-memory";
import { goingRate, scanProductUrl, shopPagesFor, type ShopPage } from "@/lib/scan";
import { summarizeTrace, type ScanTrace } from "@/lib/scan-trace";

export const huntsPerDay = (): number => Math.max(0, Math.floor(Number(process.env.HUNTS_PER_DAY || 0)) || 0);

/** Kinds of product that sell through short videos and that many shops resell. */
export const KINDS = [
  "astronaut galaxy projector", "sunset lamp projector", "crystal ball night light", "levitating moon lamp", "flame air humidifier", "rain cloud humidifier",
  "led light therapy face mask", "ice face roller", "gua sha electric massager", "blackhead remover vacuum", "heatless hair curler set", "hair growth scalp massager",
  "teeth whitening kit led", "snail mucin serum set", "nail drill kit", "eyelash growth serum", "neck and shoulder massager heated", "cervical neck stretcher",
  "posture corrector", "foot massager ems mat", "acupressure mat and pillow", "massage gun mini", "knee massager heated", "portable blender usb",
  "mini waffle maker", "electric spin scrubber", "vegetable chopper", "self stirring mug", "smart water bottle temperature", "led dog collar",
  "pet hair remover roller", "automatic cat toy ball", "dog water bottle portable", "cat water fountain", "weighted hula hoop", "resistance bands set",
  "smart jump rope", "ab roller automatic rebound", "magnetic phone mount car", "3 in 1 wireless charging station", "mini projector portable", "retro game console handheld",
  "translation earbuds", "smart ring fitness", "mini thermal printer", "digital camera kids", "car vacuum cleaner cordless", "car trunk organizer",
  "minimalist wallet card holder", "anti theft backpack", "oversized wearable blanket hoodie", "cloud slippers", "shapewear bodysuit", "moissanite necklace",
  "couples magnetic bracelet", "preserved rose bear", "star map poster", "desk treadmill walking pad", "electric lunch box", "milk frother handheld",
] as const;

export type HuntEnd = "off" | "day_done" | "waiting" | "no_shops" | "no_gap" | "no_verdict" | "fair" | "caught";
export interface HuntReport { end: HuntEnd; kind?: string; page?: { title: string; price: number }; scanId?: string; post?: Post | null; claudeUsd?: number; today: number; limit: number }

const DAY = 86400, day = () => new Date().toISOString().slice(0, 10);
const dayKey = () => `hunt:day:${day()}`;
const TRIED = "hunt:tried", CAUGHT = "hunt:caught", LAST = "hunt:last", PAGES = "hunt:pages";
/** A page cheaper than this is not a story; dearer than this is a purchase people research. In dollars. */
const FROM = 15, TO = 400;
/** How far over the going rate a page must ask before a scan is spent on it. */
export const WORTH_A_SCAN = 1.35;
const REST_DAYS = 6;

/** A plausible catch rate for a kind, from its record: uncertain while little is known. */
const hope = (tried: number, caught: number, rand: () => number): number => {
  const n = tried + 4, p = (caught + 1.6) / n;
  return p + Math.sqrt((p * (1 - p)) / n) * (rand() + rand() + rand() - 1.5) * 2;
};

/** The next kind to look at: the most promising one that has rested. */
export async function nextKind(rand: () => number = Math.random): Promise<string> {
  const redis = getRedis();
  const [tried, caught, resting] = (await redis.pipeline().hgetall(TRIED).hgetall(CAUGHT).zrange(LAST, Date.now() - REST_DAYS * DAY * 1000, "+inf", { byScore: true }).exec()) as [Record<string, unknown> | null, Record<string, unknown> | null, string[]];
  const rest = new Set((resting ?? []).map(String));
  const rested = KINDS.filter(k => !rest.has(k));
  return [...(rested.length ? rested : KINDS)].map(kind => ({ kind, hope: hope(Number(tried?.[kind]) || 0, Number(caught?.[kind]) || 0, rand) })).sort((a, b) => b.hope - a.hope)[0].kind;
}

/** The page asking most over the going rate, or null when none asks enough to be worth a scan. */
export async function widest(pages: ShopPage[], rate: (title: string) => Promise<number | null> = goingRate): Promise<(ShopPage & { over: number }) | null> {
  const fit = pages.filter(p => p.currency === "USD" && p.price >= FROM && p.price <= TO).sort((a, b) => b.price - a.price).slice(0, 2);
  const rated = await Promise.all(fit.map(async p => { const r = await rate(p.title); return { ...p, over: r ? p.price / r : 0 }; }));
  return rated.filter(p => p.over >= WORTH_A_SCAN).sort((a, b) => b.over - a.over)[0] ?? null;
}

/** `scan` is the engine; only the offline check hands in another. */
export async function huntOnce(scan: typeof scanProductUrl = scanProductUrl): Promise<HuntReport> {
  const limit = huntsPerDay(), redis = getRedis();
  if (!limit) return { end: "off", today: 0, limit };
  const today = await redis.incr(dayKey());
  if (today === 1) await redis.expire(dayKey(), 2 * DAY);
  if (today > limit) { await redis.decr(dayKey()); return { end: "day_done", today: limit, limit }; }
  if ((await currentSpendMode()) !== "full") { await redis.decr(dayKey()); return { end: "waiting", today: today - 1, limit }; }

  const kind = await nextKind();
  const [, looked] = (await redis.pipeline().zadd(LAST, { score: Date.now(), member: kind }).hincrby(TRIED, kind, 1).exec()) as [unknown, number];
  const at = (end: HuntEnd, more: Partial<HuntReport> = {}): HuntReport => ({ end, kind, today, limit, ...more });

  const found = await shopPagesFor(kind, 1 + ((Number(looked) || 1) - 1) % 4);
  const fresh: ShopPage[] = [];
  for (const page of found) if ((await redis.zscore(PAGES, fingerprintUrl(page.url))) === null) fresh.push(page);
  if (!fresh.length) return at("no_shops");
  const target = await widest(fresh);
  if (!target) return at("no_gap");
  await redis.zadd(PAGES, { score: Date.now(), member: fingerprintUrl(target.url) });
  const page = { title: target.title, price: target.price };

  let trace: ScanTrace | null = null;
  const result = await scan(target.url, "us", "verdict", { onTrace: t => { trace = t; } });
  const claudeUsd = trace ? summarizeTrace(trace).claudeUsd : undefined;
  // Its cost is on top of the day's budget, so a hunt never makes a visitor's scan a weaker one.
  if (claudeUsd) await liftDailyBudget(claudeUsd);
  if (result.failure || result.mode !== "VERDICT" || result.analysis.verdict === "UNVERIFIED") return at("no_verdict", { page, claudeUsd });

  const facts = lineFacts(result), id = newScanId(), productKey = fingerprintUrl(target.url);
  const remark = await remarkFor({
    ...facts, savings: result.analysis.savings, markup: result.analysis.markup, productTitle: result.sourceProduct.title,
    platform: result.sourceProduct.platform, samePhoto: result.evidence?.samePhoto,
  }, id, { ...provenBy(result), ...facts, title: result.sourceProduct.title });
  if (!(await recordScan(ledgerEntry(result, { id, productKey, cached: false, remark, hunted: true })))) return at("no_verdict", { page, claudeUsd });
  // Whoever scans this page today gets the answer at once, and for nothing.
  await Promise.all([productKey, `${productKey}:verdict`].map(k => setCachedScan(k, result).catch(() => {})));
  if (result.analysis.verdict === "FAIR") return at("fair", { page, scanId: id, claudeUsd });
  await redis.hincrby(CAUGHT, kind, 1);
  return at("caught", { page, scanId: id, claudeUsd, post: await postFor(id) });
}

export async function huntsToday(): Promise<number> {
  return Number(await getRedis().get(dayKey())) || 0;
}
