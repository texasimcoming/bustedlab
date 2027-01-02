/** Where posts are kept (campaign.ts says what they are), and how one is made from a catch. */
import crypto from "crypto";
import { caseOf, writePosts } from "@/lib/brain";
import { ROOM_RULES, ROOMS, hooksFor, isPostId, nextHook, openingFor, settleWords, strength, type Post, type Room } from "@/lib/campaign";
import { matchProof, warnComment } from "@/lib/match-request";
import { getIndexEntries, getRedis, getScanRecord, type ScanRecord } from "@/lib/redis";

const INDEX = "post:index";
const key = (id: string) => `post:${id}`;
const ofScan = (scanId: string) => `post:of:${scanId}`;
const counts = (id: string) => `post:count:${id}`;
/** What a visit from a post can do that is worth counting. */
export const POST_EVENTS = ["landing_viewed", "shared_viewed", "result_shown", "checkout_clicked"] as const;

const read = (raw: unknown): Post | null => {
  try { return !raw ? null : typeof raw === "object" ? (raw as Post) : (JSON.parse(String(raw)) as Post); } catch { return null; }
};

export async function readPosts(limit = 60): Promise<Post[]> {
  const ids = (await getRedis().zrange(INDEX, 0, limit - 1, { rev: true })) as string[];
  if (!ids.length) return [];
  return ((await getRedis().mget(...ids.map(key))) as unknown[]).map(read).filter((p): p is Post => p !== null);
}

/** The post for this catch, made once. Null when the scan is not one to post. */
export async function postFor(scanId: string): Promise<Post | null> {
  const redis = getRedis();
  const made = await redis.get(ofScan(scanId));
  if (made) return read(await redis.get(key(String(made))));
  const record = await getScanRecord(scanId);
  if (!record || !strength(record)) return null;
  const id = crypto.randomBytes(8).reduce((s, b) => s + "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36], "");
  const post = await compose(record, id);
  if (!(await redis.set(ofScan(scanId), id, { nx: true }))) return postFor(scanId);
  await redis.pipeline().set(key(id), JSON.stringify(post)).zadd(INDEX, { score: post.ts, member: id }).exec();
  return post;
}

async function compose(record: ScanRecord, id: string): Promise<Post> {
  const posts = await readPosts(), c = caseOf(record), turn = posts.length;
  const hook = nextHook(posts, hooksFor(c)), opening = openingFor(hook, c);
  const written = await writePosts(c, opening, posts.slice(0, 8).flatMap(p => [p.words.tiktok, p.words.x]));
  const proof = matchProof({
    mode: "VERDICT", verdict: record.verdict, matchConfidence: record.matchConfidence, title: record.title, platform: record.platform,
    asking: record.retailPrice, found: record.wholesalePrice, original: record.retailOriginal, deliveryFee: record.proof?.offers?.found?.deliveryFee, at: record.ts,
  });
  const words = settleWords(c, written, turn);
  return { id, scanId: record.id, ts: Date.now(), hook, opening, words, reply: proof ? warnComment(proof, turn) : words.x, out: {}, views: {} };
}

/** New words for a post that has not gone out yet, with the next opening. */
export async function rewritePost(id: string): Promise<Post | null> {
  const redis = getRedis(), old = read(await redis.get(key(id)));
  const record = old && !Object.keys(old.out).length ? await getScanRecord(old.scanId) : null;
  if (!old || !record) return null;
  const post = { ...(await compose(record, id)), ts: old.ts };
  await redis.set(key(id), JSON.stringify(post));
  return post;
}

/** It went out there, or this is how many watched. */
export async function markPost(id: string, room: Room, views?: number): Promise<Post | null> {
  const redis = getRedis(), post = read(await redis.get(key(id)));
  if (!post || !ROOMS.includes(room)) return null;
  post.out[room] ??= Date.now();
  if (views !== undefined) post.views[room] = views;
  await redis.set(key(id), JSON.stringify(post));
  return post;
}

/** A visit that came from a post's own link. Only posts that exist are counted, so a made-up id makes no key. */
export async function countForPost(id: unknown, event: string): Promise<void> {
  if (!isPostId(id) || !(POST_EVENTS as readonly string[]).includes(event)) return;
  const redis = getRedis();
  if ((await redis.zscore(INDEX, id)) === null) return;
  await redis.hincrby(counts(id), event, 1);
}

export async function readCounts(ids: readonly string[]): Promise<Record<string, Record<string, number>>> {
  if (!ids.length) return {};
  const pipeline = getRedis().pipeline();
  ids.forEach(id => pipeline.hgetall(counts(id)));
  const rows = (await pipeline.exec()) as (Record<string, unknown> | null)[];
  return Object.fromEntries(ids.map((id, i) => [id, Object.fromEntries(Object.entries(rows[i] ?? {}).map(([k, v]) => [k, Number(v) || 0]))]));
}

/** The strongest catches of the last two weeks that no post has used, one for each product. */
export async function readyToPost(limit = 6): Promise<ScanRecord[]> {
  const [entries, posts] = await Promise.all([getIndexEntries({ days: 14, limit: 100 }), readPosts(200)]);
  const used = new Set(posts.map(p => p.scanId));
  return entries.filter(r => !used.has(r.id) && strength(r) > 0).sort((a, b) => strength(b) - strength(a)).slice(0, limit);
}

export const roomName = (room: Room): string => ROOM_RULES[room].name;
