import { engrave, READ_AT, tone, type Ink } from "./engrave.ts";
import { seeded } from "./gl.ts";

/**
 * THE FACE OF THE CARD: everything printed on it, drawn once.
 *
 * The product photo stands for the asking price, to scale. Below the honest
 * price it is the photo, as it is. Above it, the part somebody added, it is
 * ENGRAVED: cut into lines the way a banknote is. That is the whole idea of
 * the card in one picture. The shop is printing money, and this is how much.
 *
 * It is also what makes the card work with any photo. Most listing pictures
 * arrive about 225 pixels wide, on plain white. Enlarged, they are soft. An
 * engraving is drawn here, line by line, so it is as sharp at the size of a
 * poster as on a phone, whatever it was made from.
 *
 * Two pictures come out: `before`, the photo whole and the words not yet
 * there, and `after`, the finished face. The slab (card-slab.ts) goes from one
 * to the other. A third, `masks`, says in its three colours what is made of
 * what. Red: the metal of the rosette, a figure drawn from this scan's own two
 * prices. Green: the letters, which are inlaid. Blue: what is printed on top
 * of the glass, with the photo lying deeper behind it.
 *
 * Every measure is in card units: 1000 wide, 1250 tall. That is 4 to 5, the
 * tallest picture a feed shows whole.
 */
export const CARD_W = 1000;
export const CARD_H = 1250;
const PAD = 56;
/** Nothing on the card is smaller than this: 11 pixels on a 390 pixel phone. */
const SMALL = 32;

export interface FaceFacts {
  /** The verdict's word: BUSTED, OVERPRICED, FAIR PRICE, CLOSEST MATCH, NO MATCH. */
  word: string;
  field: string;
  ink: string;
  /** The black card: the same facts, with the light in the lines. */
  black: boolean;
  /** Nothing was proven, so nothing is printed: the plate is left blank but for the rosette. */
  blank?: boolean;
  /** Share of the height that is honest. 1 when nothing was cut. */
  kept: number;
  asking?: { label: string; text: string; struck: boolean };
  found?: { label: string; text: string };
  /** The two facts under the word: the markup and what is saved. */
  pair?: [string, string];
  line: string;
  /** EXACT MATCH, VISUAL MATCH, LOOKALIKE. */
  plate?: string;
  /** Said on the card itself when it holds: "Exact item not confirmed". */
  note?: string;
  stamp: string;
  /** What the rosette is drawn from. */
  seed: number;
  /** Written beside the price when there is no picture to show. */
  title: string;
}

export interface Face {
  before: HTMLCanvasElement;
  after: HTMLCanvasElement;
  masks: HTMLCanvasElement;
  /** Where the photo ends and where the cut runs, from the top, in card units. */
  photo: number;
  cut: number;
}

type Picture = HTMLImageElement | HTMLCanvasElement;
const sizeOf = (p: Picture) => p instanceof HTMLImageElement ? [p.naturalWidth, p.naturalHeight] : [p.width, p.height];
const sheet = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return c; };
const pen = (c: HTMLCanvasElement) => { const x = c.getContext("2d", { willReadFrequently: true })!; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; return x; };
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];

/** True when the picture stands on white paper, as most shop photos do: then it is set down in a room of ours instead of left on a white square. */
function onWhite(p: Picture): boolean {
  const n = 40, c = sheet(n, n), x = pen(c); x.fillStyle = "#fff"; x.fillRect(0, 0, n, n); x.drawImage(p, 0, 0, n, n);
  const d = x.getImageData(0, 0, n, n).data; let white = 0, all = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    if (i > 1 && j > 1 && i < n - 2 && j < n - 2) continue;
    const k = (j * n + i) * 4, lo = Math.min(d[k], d[k + 1], d[k + 2]), hi = Math.max(d[k], d[k + 1], d[k + 2]);
    all++; if (lo > 226 && hi - lo < 14) white++;
  }
  return white / all > 0.72;
}

/** The photo, filling its part of the card. */
function plate(p: Picture | null, w: number, h: number, seed: number): HTMLCanvasElement {
  const c = sheet(w, h), x = pen(c);
  if (!p) {
    // No picture: a seal on banknote paper stands in its place, and is cut like one. The name is written beside the price.
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#efedf5"); g.addColorStop(1, "#cbc5dc"); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = "#2b2144"; rosette(x, w / 2, h / 2, Math.max(w, h) * 0.56, seed, w * 0.0021);
    return c;
  }
  const [pw, ph] = sizeOf(p), studio = onWhite(p);
  if (studio) {
    // A bright studio: light falls from above, the floor turns away.
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#e4e1ec"); g.addColorStop(0.62, "#f6f5f9"); g.addColorStop(0.8, "#e9e7ef"); g.addColorStop(1, "#cfcbd9"); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const s = Math.min(w * 0.94 / pw, h * 0.94 / ph);
    x.globalCompositeOperation = "multiply"; x.drawImage(p, (w - pw * s) / 2, (h - ph * s) / 2, pw * s, ph * s); x.globalCompositeOperation = "source-over";
  } else {
    const s = Math.max(w / pw, h / ph); x.drawImage(p, (w - pw * s) / 2, (h - ph * s) / 2, pw * s, ph * s);
  }
  return c;
}

/**
 * The rosette: the woven figure on a banknote, which is there because it is
 * hard to fake. Each ring is one wave repeated at even steps between two
 * edges, so the lines cross into a lattice. The number of petals and the
 * depth of every ring come from the two prices.
 */
function rosette(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, seed: number, width: number) {
  const next = seeded(seed), petals = 9 + Math.floor(next() * 8);
  x.lineWidth = width; x.lineJoin = "round";
  const rings: [number, number, number, number, number][] = [[1, 0.74, 3, 14, 0.035], [0.72, 0.45, 2, 12, 0.05], [0.43, 0.13, 1, 14, 0.06]];
  for (const [outer, inner, times, strands, sway] of rings) {
    const waves = petals * times + Math.floor(next() * 3) * petals, depth = sway * (0.6 + next() * 0.8);
    for (let k = 0; k < strands; k++) {
      const phase = k / strands * Math.PI * 2; x.beginPath();
      for (let i = 0; i <= 1440; i++) {
        const a = i / 1440 * Math.PI * 2, edge = 1 + depth * Math.cos(petals * a), q = r * edge * ((outer + inner) / 2 + (outer - inner) / 2 * Math.sin(waves / 2 * a + phase) * (0.9 + 0.1 * Math.cos(petals * a)));
        if (i) x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); else x.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
      }
      x.stroke();
    }
  }
}

/** Marks at round amounts, few enough to read as a ruler: 1, 2 or 5 times a power of ten. */
function marks(top: number): number[] {
  if (!(top > 0)) return [];
  const rough = top / 12, ten = 10 ** Math.floor(Math.log10(rough)), step = [1, 2, 5, 10].map(n => n * ten).find(n => n >= rough) ?? 10 * ten;
  return Array.from({ length: Math.floor(top / step) }, (_, i) => (i + 1) * step).filter(v => v < top * 0.985);
}

export async function drawFace(f: FaceFacts, picture: Picture | null, fonts: { display: string; text: string }, mark: Picture | null, ruler = 0, scale = 1.6): Promise<Face> {
  await Promise.all([document.fonts.load(`900 100px ${fonts.display}`), document.fonts.load(`600 40px ${fonts.text}`)]).catch(() => {});
  const S = scale, big = (z: number) => `900 ${z}px ${fonts.display}`, text = (z: number, w = 600) => `${w} ${z}px ${fonts.text}`;
  const after = sheet(CARD_W * S, CARD_H * S), x = pen(after), inner = CARD_W - PAD * 2;

  // ── How much room the words need; the photo takes all the rest. ──
  x.font = big(100);
  const probe = x.measureText(f.word), wordSize = Math.min(330, inner / (probe.width / 100)), cap = probe.actualBoundingBoxAscent / 100 * wordSize;
  const fold = (s: string, size: number, rows: number) => {
    x.font = text(size); const words = s.split(/\s+/); let out: string[] = [];
    // Two rows of about the same length, never one long and one word.
    const whole = x.measureText(s).width; if (whole <= inner) return [s];
    const aim = Math.min(inner, Math.max(whole / Math.ceil(whole / inner) * 1.1, inner * 0.55));
    let row = ""; for (const w of words) { if (row && x.measureText(`${row} ${w}`).width > aim) { out.push(row); row = w; } else row = row ? `${row} ${w}` : w; } out.push(row);
    if (out.length > rows) { out = []; row = ""; for (const w of words) { if (row && x.measureText(`${row} ${w}`).width > inner) { out.push(row); row = w; } else row = row ? `${row} ${w}` : w; } out.push(row); }
    return out;
  };
  let lineSize = 41, lines = fold(f.line, lineSize, 2); while (lines.length > 2 && lineSize > SMALL + 1) lines = fold(f.line, --lineSize, 2);
  const pairSize = f.pair ? (() => { x.font = big(100); return Math.min(86, (inner - 40) / ((x.measureText(f.pair[0]).width + x.measureText(f.pair[1]).width) / 100)); })() : 0;
  const foot = 54, lead = lineSize * 1.3;
  const below = 40 + cap + (f.pair ? 30 + pairSize * 0.72 : 0) + 38 + lines.length * lead + (f.note ? SMALL * 1.5 : 0) + 30 + foot + 42;
  const photo = Math.round(CARD_H - below), cut = f.kept >= 1 ? 0 : Math.round(photo * (1 - f.kept));

  // ── The photo, before and after. ──
  const real = f.blank ? sheet(CARD_W * S, photo * S) : plate(picture, CARD_W * S, photo * S, f.seed);
  const field = rgb(f.field), ground = (f.black ? [13, 11, 20] : field) as Ink;
  const line = (f.black ? field : field.map(v => v * (f.ink === "#ffffff" ? 0.16 : 0.1))) as Ink;
  x.fillStyle = f.black ? "#0d0b14" : f.field; x.fillRect(0, 0, after.width, after.height);
  x.drawImage(real, 0, 0);
  if (cut) {
    const small = sheet(READ_AT, READ_AT * photo / CARD_W), k = pen(small); k.drawImage(real, 0, 0, small.width, small.height);
    const rows = Math.round(cut * S), made = x.createImageData(after.width, rows);
    engrave(tone(k.getImageData(0, 0, small.width, small.height).data, small.width, small.height), made.data, after.width, Math.round(photo * S), rows, ground, line, S); x.putImageData(made, 0, 0);
  }

  const before = sheet(after.width, after.height), b = pen(before);
  b.fillStyle = "#0d0b14"; b.fillRect(0, 0, before.width, before.height); b.drawImage(real, 0, 0);

  // ── The words. ──
  const words = sheet(after.width, after.height), prints = sheet(after.width, after.height), card = x;
  const write = (on: HTMLCanvasElement) => { const c = pen(on); c.scale(S, S); c.textBaseline = "alphabetic"; return c; };
  const w = write(words);
  const ink = f.black ? "#ffffff" : f.ink;
  let y = photo + 40 + cap;
  w.font = big(wordSize); w.fillStyle = f.black ? f.field : f.ink; w.fillText(f.word, PAD - wordSize * 0.02, y); 
  w.fillStyle = ink;
  if (f.pair) { y += 30 + pairSize * 0.72; w.font = big(pairSize); w.fillText(f.pair[0], PAD, y); w.textAlign = "right"; w.fillText(f.pair[1], CARD_W - PAD, y); w.textAlign = "left"; }
  y += 38 - lead + lineSize * 0.76;
  w.font = text(lineSize); for (const row of lines) { y += lead; w.fillText(row, PAD, y); }
  if (f.note) { y += SMALL * 1.6; w.font = text(SMALL); w.globalAlpha = 0.86; w.fillText(f.note, PAD, y); w.globalAlpha = 1; }
  const base = CARD_H - 42;
  if (mark) w.drawImage(mark, PAD, base - foot + 1, foot, foot);
  w.font = big(50); w.fillText("bustedlab.com", PAD + (mark ? foot + 16 : 0), base - foot / 2 + 18);
  w.textAlign = "right"; w.font = text(SMALL);
  if (f.plate) { w.font = text(SMALL, 700); w.fillText(f.plate, CARD_W - PAD, base - foot / 2 - 6); w.font = text(SMALL - 2); w.globalAlpha = 0.86; w.fillText(f.stamp, CARD_W - PAD, base - foot / 2 + 29); w.globalAlpha = 1; }
  else { w.globalAlpha = 0.86; w.fillText(f.stamp, CARD_W - PAD, base - foot / 2 + 11); w.globalAlpha = 1; }
  w.textAlign = "left";

  // ── The ruler and the two prices. ──
  const q = write(prints);
  if (ruler > 0) marks(ruler).forEach((v, i) => { const at = photo - v / ruler * photo, over = at < cut, long = i % 5 === 4; q.fillStyle = over ? ink : "#ffffff"; if (!over) { q.fillStyle = "rgba(11,10,16,0.55)"; q.fillRect(CARD_W - (long ? 51 : 30), at - 3, long ? 51 : 30, 7); q.fillStyle = "#ffffff"; } q.fillRect(CARD_W - (long ? 50 : 29), at - 2, long ? 50 : 29, 5); });
  const price = (label: string, amount: string, size: number, o: { right?: boolean; top: number; box?: boolean; struck?: boolean }) => {
    q.font = big(size); const pw = q.measureText(amount).width; q.font = text(SMALL + 2); const lw = q.measureText(label).width, w = Math.max(pw, lw), h = SMALL + 14 + size * 0.74, left = o.right ? CARD_W - PAD - 22 - w : PAD;
    if (o.box) { q.fillStyle = "#0b0a10"; q.beginPath(); q.roundRect(left - 26, o.top - 24, w + 52, h + 48, 26); q.fill(); }
    q.fillStyle = o.box ? "#ffffff" : ink; q.textAlign = o.right ? "right" : "left"; const ax = o.right ? left + w : left;
    q.font = text(SMALL + 2); q.fillText(label, ax, o.top + SMALL * 0.8); q.font = big(size); q.fillText(amount, ax, o.top + h); q.textAlign = "left";
    if (o.struck) { q.fillRect(ax - (o.right ? pw : 0) - 10, o.top + h - size * 0.41, pw + 20, Math.max(6, size * 0.07)); }
    return h;
  };
  if (f.asking) {
    const room = cut - 60, size = Math.min(128, room - SMALL - 30);
    // The engraving is thinned out behind the figure, so it reads at once.
    if (cut && size >= 62) {
      q.font = big(size); const w = Math.max(q.measureText(f.asking.text).width, 250), h = SMALL + 14 + size * 0.74, top = Math.min(92, Math.max(40, (cut - h) / 2 - 4)), cx = CARD_W - PAD - 22 - w / 2, cy = top + h / 2;
      card.save(); card.scale(S, S); card.beginPath(); card.rect(0, 0, CARD_W, cut); card.clip(); card.translate(cx, cy); card.scale(1, (h / 2 + 90) / (w / 2 + 130)); const r = w / 2 + 130, g = card.createRadialGradient(0, 0, r * 0.35, 0, 0, r), flat = ground.join(",");
      g.addColorStop(0, `rgba(${flat},0.96)`); g.addColorStop(0.6, `rgba(${flat},0.8)`); g.addColorStop(1, `rgba(${flat},0)`); card.fillStyle = g; card.fillRect(-r, -r, r * 2, r * 2); card.restore();
      price(f.asking.label, f.asking.text, size, { right: true, top, struck: f.asking.struck });
    } else price(f.asking.label, f.asking.text, 104, { right: true, top: 62, box: true, struck: false });
  }
  // The price it sells for stands whole on one piece: under the cut, or right above it when the honest part is too thin to hold it. The cut never runs through a figure.
  const foundH = SMALL + 14 + 128 * 0.74, thin = cut > 0 && photo - cut < foundH + 84;
  if (f.found) price(f.found.label, f.found.text, 128, { top: !cut ? photo - foundH - 58 : thin ? cut - foundH - 50 : cut + 48, box: true });
  if (!picture && !f.blank && f.title) {
    // The name, in the widest place the prices leave free.
    const low = !thin, left = low ? (f.found ? 470 : PAD) : PAD, wide = low ? CARD_W - PAD - 26 - left : 440, top = low ? Math.max(cut + 48, photo - 330) : 62, tall = low ? photo - 44 - top : cut - foundH - 190;
    let size = 76, rows: string[] = [];
    for (; size >= SMALL; size -= 2) { q.font = big(size); rows = []; let row = ""; for (const t of f.title.split(/\s+/)) { if (row && q.measureText(`${row} ${t}`).width > wide) { rows.push(row); row = t; } else row = row ? `${row} ${t}` : t; } rows.push(row); if (rows.length <= 4 && rows.length * size <= tall && rows.every(t => q.measureText(t).width <= wide)) break; }
    rows = rows.slice(0, 4); const h = rows.length * size * 0.98, box = Math.max(...rows.map(t => q.measureText(t).width)), at = low ? CARD_W - PAD - 26 - box : left + 26, y0 = low ? photo - 44 - h : top;
    q.fillStyle = "#0b0a10"; q.beginPath(); q.roundRect(at - 26, y0 - 24, box + 52, h + 40, 26); q.fill(); q.fillStyle = "#ffffff"; rows.forEach((t, i) => q.fillText(t, at, y0 + size * (0.76 + i * 0.98)));
  }
  card.drawImage(words, 0, 0); card.drawImage(prints, 0, 0);

  // ── What each part is made of. ──
  const only = (src: HTMLCanvasElement, colour: string) => { const c = sheet(src.width, src.height), k = pen(c); k.drawImage(src, 0, 0); k.globalCompositeOperation = "source-in"; k.fillStyle = colour; k.fillRect(0, 0, c.width, c.height); return c; };
  const masks = sheet(after.width, after.height), m = pen(masks); m.fillStyle = "#000"; m.fillRect(0, 0, masks.width, masks.height);
  m.save(); if (f.blank) { m.scale(S, S); m.strokeStyle = "#f00"; rosette(m, CARD_W / 2, photo * 0.5, photo * 0.44, f.seed, 1.5); } else { m.beginPath(); m.rect(0, photo * S, masks.width, masks.height - photo * S); m.clip(); m.scale(S, S); m.strokeStyle = "#f00"; rosette(m, CARD_W * 0.79, photo + below * 0.55, below * 0.82, f.seed, 1.25); } m.restore();
  // No metal runs over anything printed, and the letters stand a little proud.
  m.drawImage(only(words, "#0f0"), 0, 0); m.drawImage(only(prints, "#00f"), 0, 0);
  return { before, after, masks, photo, cut };
}

/**
 * The card laid flat, for paper and for a browser that cannot draw the slab:
 * the same face with the piece off, no light and no shadow. `width` is the
 * card's own, in pixels; the picture is a little wider, for the loose piece.
 */
export function paintFlat(f: Face, width: number, o: { turn: boolean; black: boolean; paper?: string }): HTMLCanvasElement {
  const out = sheet(width * 1.06, width * 1.36), x = pen(out), k = width / CARD_W, face = sheet(f.after.width, f.after.height), p = pen(face);
  if (o.paper) { x.fillStyle = o.paper; x.fillRect(0, 0, out.width, out.height); }
  p.drawImage(f.after, 0, 0);
  // The rosette, in ink instead of metal.
  const metal = sheet(face.width, face.height), m = pen(metal), d0 = pen(f.masks).getImageData(0, 0, face.width, face.height), a = d0.data;
  for (let i = 0; i < a.length; i += 4) { const on = a[i]; a[i] = a[i + 1] = a[i + 2] = 255; a[i + 3] = on; }
  m.putImageData(d0, 0, 0); m.globalCompositeOperation = "source-in";
  if (o.black) { const g = m.createLinearGradient(face.width * 0.3, 0, face.width, face.height); ["#8a6ff0", "#43d9ff", "#12d596", "#ffc414", "#ff5db1"].forEach((c, i) => g.addColorStop(i / 4, c)); m.fillStyle = g; } else m.fillStyle = "#ffffff";
  m.fillRect(0, 0, face.width, face.height); p.globalAlpha = o.black ? 0.6 : 0.2; p.drawImage(metal, 0, 0); p.globalAlpha = 1;
  x.translate((out.width - width) / 2, width * 0.085); x.scale(k, k);
  const part = (from: number, to: number, corners: number[]) => { x.save(); x.beginPath(); x.roundRect(0, from, CARD_W, to - from, corners); x.clip(); x.drawImage(face, 0, 0, CARD_W, CARD_H); x.restore(); };
  if (!f.cut) part(0, CARD_H, [50]);
  else { part(f.cut, CARD_H, [0, 0, 50, 50]); x.save(); x.translate(6, f.cut - 12); if (o.turn) x.rotate(-0.034); x.translate(0, -f.cut); part(0, f.cut, [50, 50, 0, 0]); x.restore(); }
  return out;
}
