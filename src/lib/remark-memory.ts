/**
 * What the last cards said, so the next one says something else.
 *
 * The line is written for this scan (brain.ts), with the last ones in front
 * of the writer so it cannot fall into a habit. When nothing usable comes back
 * in time, one written in advance is chosen from what the scan measured.
 *
 * Site-wide rather than per person: cards are screenshots, and the same line
 * under two products in one feed is what makes a machine look like one. Two
 * short lists in Redis. If they cannot be read the line is still chosen, from
 * the scan alone.
 */
import { getRedis } from "@/lib/redis";
import { caseOf, writeLine, type CaseInput } from "@/lib/brain";
import type { TrafficSource } from "@/lib/source";
import { pickRemark, remarksFor, type VoiceFacts } from "@/lib/verdict-voice";

const key = (verdict: string) => `remark:last:${verdict}`;
const SAID = "remark:said";
const KEPT = 40;
/** How many of the last lines the writer is shown. */
const SHOWN = 14;

export async function remarkFor(facts: VoiceFacts, salt: string, scan?: CaseInput, from?: TrafficSource): Promise<string> {
  try {
    const redis = getRedis();
    // Never so many that only a handful are left to choose from.
    const window = Math.min(KEPT, Math.floor(remarksFor(facts).length * 0.7));
    const [recent, said] = (await redis.pipeline().lrange(key(facts.verdict), 0, window - 1).lrange(SAID, 0, SHOWN - 1).exec()) as [unknown[], unknown[]];
    const live = scan ? await writeLine(caseOf(scan), facts, said.map(String), salt, from) : null;
    if (live) {
      await redis.pipeline().lpush(SAID, live).ltrim(SAID, 0, KEPT - 1).exec();
      return live;
    }
    const remark = pickRemark(facts, recent.map(String), salt);
    await redis.pipeline().lpush(key(facts.verdict), remark.id).ltrim(key(facts.verdict), 0, KEPT - 1).lpush(SAID, remark.say).ltrim(SAID, 0, KEPT - 1).exec();
    return remark.say;
  } catch (err) {
    console.error("[remark] chosen without the last ones:", (err as Error)?.message || err);
    return pickRemark(facts, [], salt).say;
  }
}
