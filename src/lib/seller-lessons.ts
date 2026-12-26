/**
 * WHAT WORKS ON SELLERS, LEARNED FROM SELLERS.
 *
 * Every answer the negotiator gives is one move against one kind of argument
 * (ARGUMENTS and MOVES in brain.ts). When the person says whether the seller
 * matched the price, the moves of that talk are marked won or lost, and once
 * there is enough of it the next writer is told what has worked. No words, no
 * shop and no person are kept: two labels and a count.
 */
import { ARGUMENTS, MOVES, type Argument, type Move } from "@/lib/brain";
import { getRedis } from "@/lib/redis";

const TABLE = "lessons:sellers";
const talkKey = (id: string) => `lessons:talk:${id}`;
const doneKey = (id: string) => `lessons:done:${id}`;
const TALK_TTL = 7 * 86_400;
/** Fewer talks than this is luck, not a lesson. */
export const ENOUGH = 20;

/** The talk so far, so an outcome can be credited to it. */
export async function noteMove(id: string, argument: Argument, move: Move | null): Promise<void> {
  if (!move) return;
  await getRedis().pipeline().lpush(talkKey(id), `${argument}|${move}`).ltrim(talkKey(id), 0, 11).expire(talkKey(id), TALK_TTL).exec();
}

/** One outcome per scan, and only for a talk that happened. */
export async function noteOutcome(id: string, won: boolean): Promise<boolean> {
  const redis = getRedis();
  const moves = [...new Set((await redis.lrange<string>(talkKey(id), 0, -1)).map(String))];
  if (!moves.length || !(await redis.set(doneKey(id), 1, { nx: true, ex: TALK_TTL }))) return false;
  const write = redis.pipeline();
  for (const move of moves) write.hincrby(TABLE, `${move}|${won ? "won" : "lost"}`, 1);
  await write.exec();
  return true;
}

let cached: { text: string; at: number } | null = null;
const CACHE_MS = 600_000;
export const forgetLessonsCache = () => { cached = null; };

/** What has worked, most reliable first, or "" while there is too little to go on. */
export async function lessons(): Promise<string> {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.text;
  let text = "";
  try {
    const table = (await getRedis().hgetall<Record<string, number | string>>(TABLE)) ?? {};
    const rows = ARGUMENTS.flatMap(argument => MOVES.map(move => {
      const won = Number(table[`${argument}|${move}|won`]) || 0, all = won + (Number(table[`${argument}|${move}|lost`]) || 0);
      return { argument, move, all, rate: all ? won / all : 0 };
    })).filter(r => r.all >= ENOUGH).sort((a, b) => b.rate - a.rate);
    text = rows.slice(0, 10).map(r => `Against "${r.argument}": "${r.move}" ended in a match ${Math.round(r.rate * 100)}% of the time (${r.all} talks)`).join("\n");
  } catch (err) {
    console.error("[lessons] unread:", (err as Error)?.message || err);
  }
  cached = { text, at: Date.now() };
  return text;
}
