import { Redis } from "@upstash/redis";
import crypto from "crypto";
import { doubtedAmong, IDENTITY_CACHE_TTL_SECONDS, type CachedIdentity } from "./identity-cache.ts";
import { marksOf, packPrint, printOf, samePhoto, unpackPrint, type PhotoPrint } from "./same-photo.ts";

/**
 * EVERY PHOTO WE HAVE PROVEN, FOUND AGAIN BY ANYONE.
 *
 * Shops that resell one product use one picture. Once a scan has confirmed
 * what a picture sells for elsewhere, the next shop using that picture needs no
 * search and no model: the picture is looked up here, laid over the stored one
 * (same-photo.ts), and the answer is reused if the names agree as well. The
 * more people scan, the more of the market is already known.
 *
 * The print is always taken on the server, from the bytes the server fetched,
 * so nobody can file one product's answer under another one's picture. What is
 * stored is a 48 pixel print of a shop's product picture, never a visitor's
 * photo. Same life as every remembered product: a week, with the price read
 * again after an hour (withCurrentPrice in scan.ts).
 */
export interface RememberedPhoto {
  print: ReturnType<typeof packPrint>;
  /** What the listings with this photo call it. */
  names: string[];
  entry: CachedIdentity;
}

/**
 * One price asked for the thing in a photo. `site` is a shop our own search
 * found. A shop somebody scanned has none: its name came from the page they
 * chose, so it is counted and never printed on another person's result.
 */
export interface PhotoPrice { site: string; price: number }

let _redis: Redis | null = null;
const redis = (): Redis => (_redis ??= new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || "https://placeholder.upstash.io",
  token: process.env.UPSTASH_REDIS_REST_TOKEN || "placeholder",
}));
const parsed = <T>(raw: unknown): T | null => {
  try { return (typeof raw === "string" ? JSON.parse(raw) : raw) as T; } catch { return null; }
};

/** The remembered product this photo belongs to, if `accept` agrees it is safe to reuse. */
export async function recallPhoto(print: PhotoPrint | null, accept: (known: RememberedPhoto) => boolean): Promise<(RememberedPhoto & { id: string }) | null> {
  if (!print) return null;
  try {
    const marks = marksOf(print);
    const ids = await redis().mget<(string | null)[]>(...marks.map(m => `photo:m:${m}`));
    const unique = [...new Set(ids.filter((id): id is string => !!id))];
    if (unique.length === 0) return null;
    const found = (await redis().mget<unknown[]>(...unique.map(id => `photo:p:${id}`))).map(raw => parsed<RememberedPhoto>(raw));
    const at = found.findIndex(known => !!known?.entry && known.entry.confidence === "exact" && known.entry.price > 0 && samePhoto(print, unpackPrint(known.print)) && accept(known));
    if (at < 0 || (await doubtedAmong([found[at]!.entry.productUrl])).size) return null;
    return { ...found[at]!, id: unique[at] };
  } catch {
    return null;
  }
}

/** Remembers a confirmed product under each picture that showed it, and says under which ids. */
export async function rememberPhotos(images: (Buffer | null)[], names: string[], entry: CachedIdentity): Promise<string[]> {
  const left = IDENTITY_CACHE_TTL_SECONDS - Math.floor((Date.now() - (entry.foundAt ?? entry.at)) / 1000);
  if (entry.confidence !== "exact" || !(entry.price > 0) || left <= 0) return [];
  try {
    const prints = (await Promise.all(images.map(image => (image ? printOf(image) : null)))).filter((p): p is PhotoPrint => !!p);
    const distinct = prints.filter((p, i) => !prints.slice(0, i).some(q => samePhoto(p, q)));
    return await Promise.all(distinct.map(async print => {
      const id = crypto.createHash("sha256").update(print.pixels).digest("hex").slice(0, 20);
      const known: RememberedPhoto = { print: packPrint(print), names: names.filter(Boolean).map(n => n.slice(0, 160)), entry };
      await redis().set(`photo:p:${id}`, JSON.stringify(known), { ex: left });
      await Promise.all(marksOf(print).map(m => redis().set(`photo:m:${m}`, id, { ex: left })));
      return id;
    }));
  } catch {
    /* a memory that cannot be written costs money, never correctness */
    return [];
  }
}

// ── WHAT EVERY SCAN ADDS ──
//
// One search sees the shops that search returned. The next one sees others,
// and a pasted link shows a shop no search listed at all. Kept together under
// the photo, they are the whole ladder of what one thing is sold for, and it
// grows a rung with every scan. A rung is dropped after a week.
const RUNGS = 24;

/** Adds the prices seen in this scan, and gives back every price known for the photo, cheapest first. */
export async function notePhotoPrices(id: string | undefined, seen: PhotoPrice[], asker?: { site: string; price: number }): Promise<PhotoPrice[]> {
  if (!id) return seen;
  const key = `photo:a:${id}`, now = Date.now();
  try {
    const kept = (await redis().hgetall<Record<string, unknown>>(key)) || {};
    const known = Object.entries(kept).map(([field, raw]) => ({ field, ...(parsed<{ price: number; at: number }>(raw) ?? { price: 0, at: 0 }) }))
      .filter(r => r.price > 0 && now - r.at < IDENTITY_CACHE_TTL_SECONDS * 1000);
    const added: Record<string, string> = {};
    for (const { site, price } of seen) if (site) added[site] = JSON.stringify({ price, at: now });
    // Whoever scans a shop decides which shop that is, so it is filed apart.
    if (asker && asker.price > 0) added[`asked:${asker.site}`] = JSON.stringify({ price: asker.price, at: now });
    if (Object.keys(added).length && known.length < RUNGS) await redis().pipeline().hset(key, added).expire(key, IDENTITY_CACHE_TTL_SECONDS).exec();
    const all = new Map<string, PhotoPrice>(seen.map(s => [s.site, s]));
    for (const r of known) {
      const asked = r.field.startsWith("asked:"), site = asked ? r.field.slice(6) : r.field;
      if (site !== asker?.site && !all.has(site)) all.set(site, { site: asked ? "" : site, price: r.price });
    }
    return [...all.values()].sort((a, b) => a.price - b.price);
  } catch {
    return seen;
  }
}
