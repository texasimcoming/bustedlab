import sharp from "sharp";
import { engrave, READ_AT, tone, type Ink } from "./engrave.ts";
import { fetchPublic } from "./net-guard.ts";

/**
 * The two halves of a card's photo for a link preview, made on the server:
 * the part that was added, engraved, and the part that is honest, as it is.
 * Cut by the same hand as the card on the screen (engrave.ts).
 *
 * Every failure is null, and the preview is then drawn without a photo: a
 * message never waits on a shop's server for more than three seconds.
 */
export interface PhotoHalves { top: string | null; bottom: string; cut: number }
const MAX_BYTES = 8 * 1024 * 1024;
const uri = (b: Buffer) => `data:image/jpeg;base64,${b.toString("base64")}`;

export async function photoHalves(address: string, w: number, h: number, kept: number, field: string, white: boolean): Promise<PhotoHalves | null> {
  try {
    const res = await fetchPublic(address, { signal: AbortSignal.timeout(3000) });
    if (!res?.ok || Number(res.headers.get("content-length") || 0) > MAX_BYTES) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    return bytes.byteLength > MAX_BYTES ? null : await cutPhoto(bytes, w, h, kept, field, white);
  } catch {
    return null;
  }
}

/** The same, from the picture itself. */
export async function cutPhoto(bytes: Buffer, w: number, h: number, kept: number, field: string, white: boolean): Promise<PhotoHalves | null> {
  try {
    const source = sharp(bytes, { limitInputPixels: 40e6 }).rotate().flatten({ background: "#ffffff" }).toColourspace("srgb").removeAlpha();
    const n = 40, edge = await source.clone().resize(n, n, { fit: "fill" }).raw().toBuffer(); let pale = 0, all = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (i > 1 && j > 1 && i < n - 2 && j < n - 2) continue; const k = (j * n + i) * 3, lo = Math.min(edge[k], edge[k + 1], edge[k + 2]), hi = Math.max(edge[k], edge[k + 1], edge[k + 2]); all++; if (lo > 226 && hi - lo < 14) pale++; }
    const studio = pale / all > 0.72;
    const photo = await (studio ? source.clone().resize(Math.round(w * 0.92), Math.round(h * 0.92), { fit: "contain", background: "#ffffff" }).extend({ top: Math.round(h * 0.04), bottom: h - Math.round(h * 0.92) - Math.round(h * 0.04), left: Math.round(w * 0.04), right: w - Math.round(w * 0.92) - Math.round(w * 0.04), background: "#ffffff" }) : source.clone().resize(w, h, { fit: "cover" })).ensureAlpha().raw().toBuffer();
    // A bright studio instead of a white square: light from above, the floor turning away.
    if (studio) for (let j = 0; j < h; j++) { const v = j / h, lit = v < 0.62 ? 0.9 + 0.07 * (v / 0.62) : 0.97 - 0.15 * ((v - 0.62) / 0.38); for (let i = 0; i < w; i++) { const k = (j * w + i) * 4; photo[k] *= lit; photo[k + 1] *= lit; photo[k + 2] *= Math.min(1, lit + 0.03); } }
    const cut = Math.round(h * (1 - kept)), jpeg = (b: Buffer, rows: number) => sharp(b, { raw: { width: w, height: rows, channels: 4 } }).removeAlpha().jpeg({ quality: 90, chromaSubsampling: "4:4:4" }).toBuffer();
    const bottom = uri(await jpeg(photo.subarray(cut * w * 4), h - cut));
    if (cut < 4) return { top: null, bottom, cut: 0 };
    const ah = Math.round(READ_AT * h / w), small = await sharp(photo, { raw: { width: w, height: h, channels: 4 } }).resize(READ_AT, ah, { fit: "fill" }).raw().toBuffer();
    const ground = [1, 3, 5].map(i => parseInt(field.slice(i, i + 2), 16)) as Ink, made = Buffer.alloc(w * cut * 4);
    engrave(tone(small, READ_AT, ah), made, w, h, cut, ground, ground.map(v => v * (white ? 0.16 : 0.1)) as Ink, 0.8);
    return { top: uri(await jpeg(made, cut)), bottom, cut };
  } catch {
    return null;
  }
}
