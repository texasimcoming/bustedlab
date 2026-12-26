import sharp from "sharp";

/**
 * THE SAME PHOTO, PROVEN BY ARITHMETIC.
 *
 * Shops that resell a factory product mostly reuse the factory's picture. When
 * two listings show the same picture, no model has to say so: the pictures can
 * be laid over each other and measured. That costs nothing, takes
 * milliseconds, and gives the same answer every time.
 *
 * It says "same" or it says nothing. Two pictures that are not the same prove
 * nothing about the products, so everything it does not recognise goes to the
 * gate as before. scripts/check-same-photo.mjs holds it to that on real
 * listing pictures.
 *
 * How: plain borders are cut off (shops pad to a square, thumbnails crop), what
 * is left is brought to one small size, and the two are compared square by
 * square, in colour. Every square has to agree, not only the average: the same
 * product in another colour, or a different product on the same white
 * background, agrees nearly everywhere and is wrong in a few squares.
 */
const SIDE = 48;
const BLOCKS = 8;

export interface PhotoPrint {
  pixels: Uint8Array;
  /** Width over height of what is left once plain borders are cut off. */
  aspect: number;
  /** How much there is to compare: the spread of brightness, 0 to 127. */
  detail: number;
  /** The picture without its plain borders. */
  cut: Buffer;
}

export async function printOf(image: Buffer): Promise<PhotoPrint | null> {
  try {
    const flat = await sharp(image).rotate().flatten({ background: "#ffffff" }).toColourspace("srgb").png({ compressionLevel: 1 }).toBuffer();
    const cut = await sharp(flat).trim({ threshold: 18 }).png({ compressionLevel: 1 }).toBuffer({ resolveWithObject: true }).catch(() => null);
    const { data: source, info } = cut ?? (await sharp(flat).png().toBuffer({ resolveWithObject: true }));
    if (Math.min(info.width, info.height) < 80) return null;
    const pixels = await sharp(source).resize(SIDE, SIDE, { fit: "fill", kernel: "cubic" }).removeAlpha().raw().toBuffer();
    if (pixels.length !== SIDE * SIDE * 3) return null;
    let sum = 0, squares = 0;
    for (const v of pixels) { sum += v; squares += v * v; }
    const n = pixels.length;
    return { pixels: new Uint8Array(pixels), aspect: info.width / info.height, detail: Math.sqrt(Math.max(0, squares / n - (sum / n) ** 2)), cut: source };
  } catch {
    return null;
  }
}

/** How far apart two prints are: on average, and in their worst square. 0 is identical, 255 is black against white. */
export function distance(a: PhotoPrint, b: PhotoPrint): { mean: number; worst: number } {
  const size = SIDE / BLOCKS;
  const blocks = new Float64Array(BLOCKS * BLOCKS);
  for (let i = 0; i < a.pixels.length; i++) {
    const at = (i / 3) | 0;
    const block = (((at / SIDE) | 0) / size | 0) * BLOCKS + (((at % SIDE) / size) | 0);
    blocks[block] += Math.abs(a.pixels[i] - b.pixels[i]);
  }
  let total = 0, worst = 0;
  for (const sum of blocks) { total += sum; if (sum > worst) worst = sum; }
  return { mean: total / a.pixels.length, worst: worst / (size * size * 3) };
}

/** The same picture: every square agrees. Set on 943 real listing pictures (440,000 pairs): the nearest different picture is above 20. */
export const SAME_WORST = 12;
export const SAME_MEAN = 5;
const MIN_DETAIL = 14;

export function samePhoto(a: PhotoPrint | null, b: PhotoPrint | null): boolean {
  if (!a || !b || Math.abs(Math.log(a.aspect / b.aspect)) > 0.025 || Math.min(a.detail, b.detail) < MIN_DETAIL) return false;
  const { mean, worst } = distance(a, b);
  return worst <= SAME_WORST && mean <= SAME_MEAN;
}

// ── Inside a screenshot ─────────────────────────────────────────────────────
// A phone screenshot holds the shop's picture with a price and buttons around
// it. The listing's picture is slid over a small grey copy of the screenshot at
// every size, the best place is found again on a larger copy, and that piece of
// the real screenshot is then held to the same test as above.
interface Raw { data: Buffer; width: number; height: number }
interface Screen { colour: Raw; small: Raw; large: Raw }
const SMALL = 48, LARGE = 216, WIDE = 720;

const cutGrey = async (cut: Buffer, width: number, height: number): Promise<Raw> => ({
  data: await sharp(cut).resize(width, height, { fit: "fill" }).greyscale().raw().toBuffer(), width, height,
});

/** How alike the template and the patch under it are, brightness and contrast aside: 1 is the same pattern. */
function alike(field: Raw, template: Raw, left: number, top: number, skip: number): number {
  let sf = 0, st = 0, sff = 0, stt = 0, sft = 0, n = 0;
  for (let y = 0; y < template.height; y += skip) {
    let f = (top + y) * field.width + left, t = y * template.width;
    for (let x = 0; x < template.width; x += skip, f += skip, t += skip, n++) {
      const a = field.data[f], b = template.data[t];
      sf += a; st += b; sff += a * a; stt += b * b; sft += a * b;
    }
  }
  const spread = Math.sqrt((sff - (sf * sf) / n) * (stt - (st * st) / n));
  return spread > 0 ? (sft - (sf * st) / n) / spread : 0;
}

async function screenOf(photo: Buffer): Promise<Screen | null> {
  try {
    const { data, info } = await sharp(photo).rotate().flatten({ background: "#ffffff" }).toColourspace("srgb").resize({ width: WIDE }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    // Only the shape of a screenshot: a camera's photo is 4:3.
    if (info.channels !== 3 || info.height / info.width < 1.5) return null;
    const grey = async (width: number): Promise<Raw> => {
      const height = Math.round((width * info.height) / info.width);
      return { data: await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).resize(width, height, { fit: "fill" }).greyscale().raw().toBuffer(), width, height };
    };
    const [small, large] = await Promise.all([grey(SMALL), grey(LARGE)]);
    return { colour: { data, width: info.width, height: info.height }, small, large };
  } catch {
    return null;
  }
}

/** The piece of the screenshot that is this picture, or null. */
async function pieceOf(screen: Screen, listing: PhotoPrint): Promise<PhotoPrint | null> {
  const ratio = 1 / listing.aspect;
  const search = async (field: Raw, from: number, to: number, step: number, skip: number, near?: { x: number; y: number; reach: number }) => {
    let best = { score: 0, x: 0, y: 0, w: 0 };
    for (let w = Math.round(from); w <= Math.min(to, field.width); w += step) {
      const h = Math.round(w * ratio);
      if (h < 8 || h > field.height) continue;
      const template = await cutGrey(listing.cut, w, h);
      const [x0, x1] = near ? [Math.max(0, near.x - near.reach), Math.min(field.width - w, near.x + near.reach)] : [0, field.width - w];
      const [y0, y1] = near ? [Math.max(0, near.y - near.reach), Math.min(field.height - h, near.y + near.reach)] : [0, field.height - h];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const score = alike(field, template, x, y, skip);
        if (score > best.score) best = { score, x, y, w };
      }
    }
    return best;
  };
  const rough = await search(screen.small, 14, SMALL, 2, 1);
  if (rough.score < 0.8) return null;
  const up = LARGE / SMALL;
  const fine = await search(screen.large, Math.max(40, (rough.w - 2) * up), (rough.w + 2) * up, 2, 3, { x: Math.round(rough.x * up), y: Math.round(rough.y * up), reach: 7 });
  if (fine.score < 0.93) return null;
  // The few pixels either side that the grey copy cannot tell apart, on the real thing.
  const { colour } = screen;
  const scale = colour.width / LARGE;
  let centre = { x: fine.x * scale, y: fine.y * scale, w: fine.w * scale };
  let best: { worst: number; print: PhotoPrint } | null = null;
  for (const step of [scale, scale / 2]) {
    const from = centre;
    const tries: { left: number; top: number; width: number; height: number }[] = [];
    for (const dw of [-1, 0, 1]) for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
      const width = Math.round(from.w + dw * step), height = Math.round(width * ratio);
      const left = Math.round(from.x + dx * step), top = Math.round(from.y + dy * step);
      if (left >= 0 && top >= 0 && left + width <= colour.width && top + height <= colour.height) tries.push({ left, top, width, height });
    }
    const prints = await Promise.all(tries.map(async box => {
      const pixels = await sharp(colour.data, { raw: { width: colour.width, height: colour.height, channels: 3 } }).extract(box).resize(SIDE, SIDE, { fit: "fill", kernel: "cubic" }).raw().toBuffer();
      return { pixels: new Uint8Array(pixels), aspect: listing.aspect, detail: listing.detail, cut: listing.cut };
    }));
    prints.forEach((print, i) => {
      const { worst } = distance(print, listing);
      if (!best || worst < best.worst) { best = { worst, print }; centre = { x: tries[i].left, y: tries[i].top, w: tries[i].width }; }
    });
  }
  return (best as { print: PhotoPrint } | null)?.print ?? null;
}

/** The scanned photo, ready to be compared with many listings. */
export interface Scanned { print: PhotoPrint | null; screen: Screen | null }
export async function scannedPhoto(photo: Buffer): Promise<Scanned> {
  const [print, screen] = await Promise.all([printOf(photo), screenOf(photo)]);
  return { print, screen };
}

/** Whether a listing shows the scanned photo, whole or inside a screenshot. Once found in a screenshot, that piece is what later listings are compared with. */
export async function showsSamePhoto(scanned: Scanned, listing: PhotoPrint | null): Promise<boolean> {
  if (!listing) return false;
  if (samePhoto(scanned.print, listing)) return true;
  if (!scanned.screen || listing.detail < MIN_DETAIL) return false;
  const piece = await pieceOf(scanned.screen, listing);
  if (!piece || !samePhoto(piece, listing)) return false;
  scanned.print = listing;
  scanned.screen = null;
  return true;
}

// ── Finding it again ────────────────────────────────────────────────────────
/** Four short marks of a picture. Two copies of one picture share at least one, so a picture can be looked up; samePhoto then decides. */
export function marksOf(print: PhotoPrint): string[] {
  const light = (x: number, y: number): number => {
    let sum = 0;
    for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) {
      const at = ((y * 6 + j) * SIDE + Math.min(SIDE - 1, Math.round(x * 5.375) + i)) * 3;
      sum += print.pixels[at] * 0.3 + print.pixels[at + 1] * 0.59 + print.pixels[at + 2] * 0.11;
    }
    return sum;
  };
  return [0, 1, 2, 3].map(band => {
    let bits = 0;
    for (let y = band * 2; y < band * 2 + 2; y++) for (let x = 0; x < 8; x++) bits = bits * 2 + (light(x, y) > light(x + 1, y) + 60 ? 1 : 0);
    return `${band}${bits.toString(16).padStart(4, "0")}`;
  });
}

/** A print as text, for storing, and back. */
export const packPrint = (p: PhotoPrint) => ({ px: Buffer.from(p.pixels).toString("base64"), as: Number(p.aspect.toFixed(4)), de: Math.round(p.detail) });
export function unpackPrint(raw: { px?: string; as?: number; de?: number } | undefined): PhotoPrint | null {
  const pixels = new Uint8Array(Buffer.from(String(raw?.px || ""), "base64"));
  return pixels.length === SIDE * SIDE * 3 && raw?.as ? { pixels, aspect: raw.as, detail: raw.de || 0, cut: Buffer.alloc(0) } : null;
}
