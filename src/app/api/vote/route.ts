import { NextRequest, NextResponse } from "next/server";
import { castVote, countInWindow, getScanRecord, VOTE_SIDES, type VoteSide } from "@/lib/redis";
import { recordEvent } from "@/lib/analytics";

/**
 * "WOULD YOU PAY IT?", the vote on a shared scan page (WorthIt.tsx).
 *
 * The count is real votes and nothing else, so it comes back only with a
 * vote: nobody is shown which way the crowd went before they have said what
 * they think. One vote per visitor and scan a day, limited per address, and
 * only for a scan that exists.
 */
const PER_ADDRESS_PER_HOUR = 60;
const SCAN_ID = /^[a-z0-9]{8,48}$/;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const id = typeof body.id === "string" ? body.id : "";
    if (!SCAN_ID.test(id) || !(VOTE_SIDES as readonly unknown[]).includes(body.side)) {
      return NextResponse.json({ error: "invalid_vote" }, { status: 400 });
    }
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
    if ((await countInWindow("vote", ip, 3600)) > PER_ADDRESS_PER_HOUR) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    }
    if (!(await getScanRecord(id))) return NextResponse.json({ error: "no_such_scan" }, { status: 404 });
    const { counted, worth, ripoff } = await castVote(id, body.side as VoteSide, `${ip}|${req.headers.get("user-agent") || ""}`);
    if (counted) await recordEvent("vote_cast");
    return NextResponse.json({ worth, ripoff });
  } catch {
    return NextResponse.json({ error: "vote_failed" }, { status: 503 });
  }
}
