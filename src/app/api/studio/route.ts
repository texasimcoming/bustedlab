import { NextRequest, NextResponse } from "next/server";
import { ROOMS, forRoom, hookResults, hookWhy, isPostId, isRoom, type Post } from "@/lib/campaign";
import { markPost, postFor, readCounts, readPosts, readyToPost, rewritePost } from "@/lib/campaign-store";
import { huntOnce, huntsPerDay, huntsToday } from "@/lib/hunt";
import { getScanRecord, type ScanRecord } from "@/lib/redis";
import { recordToVerdictData } from "@/lib/scan-record-view";
import { inStudio } from "@/lib/studio-access";

/**
 * THE STUDIO's one door. Reading gives the posts, what is waiting to become
 * one, and what the results have taught. Writing makes a post, marks where it
 * went and how it did, or sends the machine hunting (hunt.ts). Only the owner
 * gets in (studio-access.ts). Nothing here publishes anything anywhere.
 */
export const dynamic = "force-dynamic";
// A hunt runs a whole scan, and looks for what to scan first.
export const maxDuration = 180;

const BASE = (process.env.NEXT_PUBLIC_BASE_URL || "https://bustedlab.com").replace(/\/$/, "");
const noStore = { headers: { "Cache-Control": "no-store" } };
const no = (error: string, status: number) => NextResponse.json({ error }, { status, ...noStore });

/** What the film and the card need, and no more of the record than that. */
function catchOf(record: ScanRecord) {
  const v = recordToVerdictData(record);
  return {
    scanId: record.id, title: record.title, image: v.productImageUrl ?? "", asking: record.retailPrice, found: record.wholesalePrice,
    markup: Math.round(record.markup), verdict: record.verdict, exact: record.matchConfidence === "exact", hunted: record.hunted === true, original: record.retailOriginal ?? null,
  };
}

async function show(post: Post) {
  const record = await getScanRecord(post.scanId);
  if (!record) return null;
  const page = `${BASE}/scan/${post.scanId}`;
  return {
    ...post, of: catchOf(record), page,
    text: Object.fromEntries(ROOMS.map(room => [room, forRoom(post.words[room], room, record.category, `${page}?utm_source=${room}&p=${post.id}`)])),
  };
}

export async function GET(req: NextRequest) {
  if (!inStudio(req)) return no("unauthorized", 401);
  const [posts, ready, today] = await Promise.all([readPosts(200), readyToPost(), huntsToday()]);
  const shown = posts.slice(0, 24);
  const [full, counts] = await Promise.all([Promise.all(shown.map(show)), readCounts(shown.map(p => p.id))]);
  return NextResponse.json({
    posts: full.filter(p => p !== null).map(p => ({ ...p, counts: counts[p.id] ?? {} })),
    ready: ready.map(catchOf),
    hooks: hookResults(posts).map(h => ({ ...h, why: hookWhy(h.hook) })),
    hunt: { today, limit: huntsPerDay() },
  }, noStore);
}

export async function POST(req: NextRequest) {
  if (!inStudio(req)) return no("unauthorized", 401);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const op = body?.op;
  if (op === "hunt") {
    const report = await huntOnce();
    return NextResponse.json({ ...report, post: report.post ? await show(report.post) : null }, noStore);
  }
  if (op === "post") {
    // A scan's own address, or only its id.
    const id = /([a-z0-9]{20,48})(?:[/?#]|$)/i.exec(String(body?.scan ?? ""))?.[1] ?? "";
    const post = id ? await postFor(id) : null;
    return post ? NextResponse.json({ post: await show(post) }, noStore) : no("That scan is not a catch that can be posted.", 404);
  }
  if (!isPostId(body?.id)) return no("unknown post", 400);
  if (op === "rewrite") {
    const post = await rewritePost(body.id);
    return post ? NextResponse.json({ post: await show(post) }, noStore) : no("A post that is already out keeps its words.", 409);
  }
  if (op === "out" && isRoom(body.room)) {
    const views = typeof body.views === "number" && Number.isSafeInteger(body.views) && body.views >= 0 ? body.views : undefined;
    const post = await markPost(body.id, body.room, views);
    return post ? NextResponse.json({ post: await show(post) }, noStore) : no("unknown post", 404);
  }
  return no("unknown request", 400);
}
