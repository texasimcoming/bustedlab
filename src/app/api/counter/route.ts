import { NextRequest, NextResponse } from "next/server";
import { answerSeller, caseOf, writeText, type Turn } from "@/lib/brain";
import { recordEvent } from "@/lib/analytics";
import { languageOf } from "@/lib/audience";
import { countInWindow, getScanRecord } from "@/lib/redis";
import { lessons, noteMove, noteOutcome } from "@/lib/seller-lessons";
import { isTrafficSource } from "@/lib/source";

/**
 * THE NEGOTIATOR. A seller answered; what do you say back?
 *
 * The browser sends which scan, what was said, and nothing about the product:
 * every fact comes from the scan's own record, so nobody can have this argue
 * a case we did not measure. A null answer is a normal answer: the screen then
 * shows the words written in advance.
 *
 * It costs about half a cent of Claude a reply, so it is limited per scan, per
 * address and per day, and counts against the same daily budget as scans.
 */
const PER_SCAN_PER_DAY = 40;
const PER_ADDRESS_PER_HOUR = 40;
const PER_DAY = Number(process.env.LIVE_REPLIES_PER_DAY || 600);
const SCAN_ID = /^[a-z0-9]{8,48}$/;
const SAID = 400, KEPT = 6;

const line = (v: unknown, max: number): string => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max) : "");

export async function POST(req: NextRequest) {
  try {
    const body = ((await req.json()) ?? {}) as Record<string, unknown>;
    const id = line(body.id, 60), kind = body.kind, said = line(body.said, SAID);
    if (!SCAN_ID.test(id) || !(kind === "reply" || kind === "message" || kind === "comment" || (kind === "outcome" && typeof body.won === "boolean")) || (kind === "reply" && !said)) {
      return NextResponse.json({ error: "invalid_request" }, { status: 400 });
    }
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
    if ((await countInWindow("counter", ip, 3600)) > PER_ADDRESS_PER_HOUR) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    // How it ended, for the next person (seller-lessons.ts). Nothing is asked of Claude.
    if (kind === "outcome") return NextResponse.json({ answer: await noteOutcome(id, body.won === true) });
    const record = await getScanRecord(id);
    if (!record) return NextResponse.json({ error: "no_such_scan" }, { status: 404 });
    // The same bar as the screen it serves (matchProof): an exact match with something to ask for.
    if (record.matchConfidence !== "exact" || record.verdict === "FAIR") return NextResponse.json({ error: "nothing_to_argue" }, { status: 409 });
    const [onScan, today] = await Promise.all([countInWindow("counter:scan", id, 86_400), countInWindow("counter:all", "site", 86_400)]);
    if (onScan > PER_SCAN_PER_DAY || today > PER_DAY) return NextResponse.json({ answer: null });

    const facts = caseOf({ ...record, ...record.proof });
    if (kind !== "reply") {
      const used = (Array.isArray(body.used) ? body.used : []).map((u) => line(u, 360)).filter(Boolean).slice(-4);
      return NextResponse.json({ answer: await writeText(facts, kind as "message" | "comment", used, { from: isTrafficSource(body.from) ? body.from : undefined, language: languageOf(req.headers.get("accept-language")) }) });
    }
    const talk: Turn[] = (Array.isArray(body.talk) ? body.talk : [])
      .map((t) => ({ they: line((t as Turn)?.they, SAID), you: line((t as Turn)?.you, 240) }))
      .filter((t) => t.they && t.you).slice(-KEPT);
    const answer = await answerSeller(facts, talk, said, await lessons());
    if (!answer) return NextResponse.json({ answer: null });
    await Promise.all([recordEvent("seller_answered"), noteMove(id, answer.argument, answer.move).catch(() => {})]);
    return NextResponse.json({ answer: { say: answer.say, why: answer.why } });
  } catch {
    return NextResponse.json({ error: "counter_failed" }, { status: 503 });
  }
}
