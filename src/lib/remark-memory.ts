/**
 * What the last cards said, so the next one says something else.
 *
 * Site-wide rather than per person: cards are screenshots, and the same line
 * under two products in one feed is what makes a machine look like one. One
 * short list per verdict in Redis. If it cannot be read the line is still
 * chosen, from the scan alone.
 */
import { getRedis } from "@/lib/redis";
import { pickRemark, remarksFor, type VoiceFacts } from "@/lib/verdict-voice";

const key = (verdict: string) => `remark:last:${verdict}`;
const KEPT = 40;

export async function remarkFor(facts: VoiceFacts, salt: string): Promise<string> {
  try {
    const redis = getRedis();
    // Never so many that only a handful are left to choose from.
    const window = Math.min(KEPT, Math.floor(remarksFor(facts).length * 0.7));
    const recent = (await redis.lrange<string>(key(facts.verdict), 0, window - 1)).map(String);
    const remark = pickRemark(facts, recent, salt);
    await redis.pipeline().lpush(key(facts.verdict), remark.id).ltrim(key(facts.verdict), 0, KEPT - 1).exec();
    return remark.say;
  } catch (err) {
    console.error("[remark] chosen without the last ones:", (err as Error)?.message || err);
    return pickRemark(facts, [], salt).say;
  }
}
