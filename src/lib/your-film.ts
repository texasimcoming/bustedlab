/**
 * YOUR FILM.
 *
 * Ten seconds made from one verdict, to post: the person's own product, as
 * tall as a house, in the hall the introduction film is set in (hall.ts). The
 * whole market rushes past while the price comes down, everything else goes
 * dark, and the part nobody should pay is cut off and goes under the water.
 *
 * It is drawn on the person's own device and recorded there. It says only what
 * the card says, names no shop, and nothing is uploaded.
 */
import { clamp, ease, loadPicture, mix, seeded } from "@/lib/gl";
import { COLOUR, EYE_HEIGHT, FAR, openWorld, type Beam, type Glass } from "@/lib/hall";

export interface FilmFacts {
  image: string;
  asking: number;
  found: number;
  /** Already worded for the card: "$59.99". */
  askingText: string;
  foundText: string;
  /** Rounded percent, the figure on the card. */
  markup: number;
  verdict: "HIGH_MARKUP" | "OVERPRICED";
  /** The card says EXACT MATCH, so "same product" may be said. */
  exact: boolean;
  /** The asking price was typed in by the person scanning. */
  typed?: boolean;
  /** A first line for a post (campaign.ts). It is there from the first frame, because that is the one people stop at. */
  opening?: string;
  /** Writes a figure between the two the way the card writes prices. */
  write: (value: number) => string;
}

export const FILM_SECONDS = 10;
export const FILM_SOUND = "/film/yours.mp3";
const CUT = 3.2;
/** The pane, in metres: how wide, how tall, how far away, and how high over the water it hangs. */
const PW = 4.5, PH = 5.6, AWAY = 9, LOW = 0.1;
/** The film is laid out on a page this big, whatever size it is drawn at. */
const PAGE_W = 540, PAGE_H = 960, LENS = 779, WATERLINE = 652;

/** Only a verdict against the shop has a part to cut off, and a cut has to be big enough to see. */
export function canFilm(f: { verdict: string; asking: number; found: number; image?: string | null }): boolean {
  return (f.verdict === "HIGH_MARKUP" || f.verdict === "OVERPRICED") && !!f.image && f.found > 0 && f.asking > f.found;
}

/** Where on the pane the honest price is: to scale, inside what the picture can show. */
export const cutHeight = (asking: number, found: number) => PH * clamp(found / asking, 0.1, 0.9);

/** The light's height, and so the price beside it, at any second. */
export function laserAt(t: number, cut: number): number { return mix(PH, cut, ease(0.95, CUT - 0.35, t)); }

/** How the part that came off falls: it tips over its corner, slowly, then it is gone. */
export function fallAt(after: number): { roll: number; x: number; y: number } {
  if (after <= 0) return { roll: 0, x: 0, y: 0 };
  const t = after < 0.25 ? after : after < 0.75 ? 0.25 + (after - 0.25) * 0.5 : 0.5 + (after - 0.75) * 1.35, free = Math.max(0, t - 0.5);
  return { roll: -(0.07 * ease(0, 0.12, t) + 1.55 * t * t), x: 2.2 * free, y: -7.5 * free * free };
}

/** One line while it is short, otherwise two of about the same length. */
export function openingLines(s: string): string[] {
  if (s.length <= 16) return [s];
  const words = s.split(" ");
  let best = 1;
  for (let i = 1; i < words.length; i++) if (Math.abs(words.slice(0, i).join(" ").length - s.length / 2) < Math.abs(words.slice(0, best).join(" ").length - s.length / 2)) best = i;
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

export interface YourFilm {
  canvas: HTMLCanvasElement;
  render: (t: number) => void;
  /** Milliseconds one frame costs here, measured, to choose the size with. */
  measure: () => number;
  resize: (width: number) => void;
  dispose: () => void;
}

/** The picture, cropped to the pane. A wide one is shown nearly whole, on a soft copy of itself. */
function pane(pic: HTMLImageElement) {
  const P = document.createElement("canvas"); P.width = 1008; P.height = 1254;
  const c = P.getContext("2d")!, pw = pic.naturalWidth, ph = pic.naturalHeight, r = P.width / P.height;
  const cover = Math.max(P.width / pw, P.height / ph), k = Math.min(cover, 1.3 * Math.min(P.width / pw, P.height / ph)), w = pw * k, h = ph * k;
  c.fillStyle = "#fff"; c.fillRect(0, 0, P.width, P.height); c.imageSmoothingQuality = "high";
  if (k < cover) { const s = document.createElement("canvas"); s.width = 12; s.height = 15; s.getContext("2d")!.drawImage(pic, (pw - ph * r) / 2, 0, ph * r, ph, 0, 0, 12, 15); c.drawImage(s, 0, 0, P.width, P.height); }
  c.drawImage(pic, (P.width - w) / 2, (P.height - h) / 2, w, h);
  // A white studio picture is as bright as a lamp: it is turned down to what a dark photo gives.
  const tiny = document.createElement("canvas"); tiny.width = tiny.height = 8; const q = tiny.getContext("2d", { willReadFrequently: true })!; q.drawImage(P, 0, 0, 8, 8);
  const d = q.getImageData(0, 0, 8, 8).data; let bright = 0; for (let i = 0; i < 256; i += 4) bright += Math.pow((d[i] + d[i + 1] + d[i + 2]) / 765, 2.2) / 64;
  return { P, level: clamp(0.55 / Math.max(0.12, bright), 0.6, 1.55) };
}

export async function buildFilm(f: FilmFacts, fonts: { display: string; text: string }, width = 1080): Promise<YourFilm> {
  const pic = await loadPicture(f.image);
  await Promise.all([document.fonts.load(`900 100px ${fonts.display}`), document.fonts.load(`600 40px ${fonts.text}`)]).catch(() => {});
  const stage = document.createElement("canvas"), canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2d");
  const world = await openWorld(stage, false, 46);
  const { P, level } = pane(pic);
  world.paint("photo", P);

  let W = 0, H = 0;
  const resize = (w: number) => { W = w; H = Math.round(w * 16 / 9); canvas.width = W; canvas.height = H; };
  resize(width);

  const cut = cutHeight(f.asking, f.found), busted = f.verdict === "HIGH_MARKUP", word = busted ? "BUSTED" : "OVERPRICED", tint = busted ? COLOUR.red : [1, 0.5, 0.03];
  const letters = document.createElement("canvas"), lc = letters.getContext("2d")!; lc.font = `900 400px ${fonts.display}`;
  const lm = lc.measureText(word), up = lm.actualBoundingBoxAscent; letters.width = Math.ceil(lm.width + 24); letters.height = Math.ceil(up + 24);
  lc.font = `900 400px ${fonts.display}`; lc.fillStyle = "#000"; lc.fillRect(0, 0, letters.width, letters.height); lc.fillStyle = "#fff"; lc.fillText(word, 12, up + 12);
  world.paint("word", letters);
  const WIDE = PW * 1.06, TALL = WIDE * letters.height / letters.width;

  const rnd = seeded(3), sparks: number[] = [];
  for (let i = 0; i < 1100; i++) {
    const burst = i > 380, at = burst ? CUT + rnd() * 0.1 : mix(1.0, CUT - 0.34, rnd());
    sparks.push((rnd() - 0.5) * PW, LOW + laserAt(at, cut), AWAY - 0.05, at, (rnd() - 0.5) * (burst ? 9 : 2.4), (rnd() - 0.25) * (burst ? 7 : 2), -rnd() * (burst ? 5 : 1.2), rnd());
  }
  world.strike(sparks);

  const per = LENS / AWAY;
  /** A height on the pane, on the page. */
  const py = (z: number) => WATERLINE + (EYE_HEIGHT - LOW - z) * per;
  const zoomAt = (t: number) => 1 + 0.05 * ease(0, CUT, t) + 0.06 * ease(CUT + 0.1, 8, t) + 0.035 * (t > CUT ? Math.exp(-(t - CUT) * 5) : 0);

  const scene = (t: number) => {
    const z = laserAt(t, cut), after = t - CUT, burst = after > 0, end = ease(7.6, 8.3, t);
    const fire = ease(0.75, 0.98, t) * (1 - ease(0, 0.25, after)) * (after > -0.3 && after < 0 ? 0.6 : 1);
    const hit = burst ? Math.exp(-after * 5) : 0, lit = ease(0.05, 0.5, t) * (t > 0.16 && t < 0.21 ? 0.35 : 1);
    const mid = PH / 2, at = [0, LOW + mid, AWAY], half = [PW / 2, PH / 2], yaw = mix(-0.11, 0.05, ease(0, 3, t)) + 0.05 * ease(3.2, 9, t);
    const reading = ease(0.7, 1.1, t) * (1 - ease(-0.3, 0, after));
    const base: Glass = { id: "photo", at, half, yaw, pitch: 0, edge: COLOUR.white, glow: 0.42 + 0.3 * (1 - reading), lum: 1.05 * level * lit, grey: 0, alpha: lit, scan: z / PH, lines: reading, thick: 6 };
    const glass: Glass[] = [];
    if (burst) {
      // The sign lights up with a stutter, standing on what is left.
      const w = after < 0.42 ? 0 : ease(0.42, 0.5, after) * (after > 0.54 && after < 0.6 ? 0.25 : 1) * (1 - ease(7.3, 7.65, t));
      if (w > 0.01) glass.push({ id: "word", at: [0, LOW + cut + 0.1 + TALL / 2, AWAY + 0.15], half: [WIDE / 2, TALL / 2], yaw, pitch: 0, edge: tint, glow: w, lum: 1, grey: 0, alpha: w, scan: 1, lines: 0, thick: 9, ink: true });
      // At the end it goes back to where everything else for sale is.
      const back = ease(7.5, 9, t);
      if (back < 0.99) {
        const green = ease(1.1, 1.5, after) * (1 - end), heat = Math.exp(-after * 1.6);
        glass.push({ ...base, part: [-99, cut - mid], hot: Math.max(heat * 2.4, green * 1.5), hotc: green > 0.02 ? COLOUR.green.map((c, i) => mix(tint[i], c, green)) : tint, at: [0, at[1], AWAY + 46 * back * back], lum: base.lum * (1 - 0.34 * ease(1.2, 1.7, after)) * (1 - 0.9 * ease(0.5, 1, back)), glow: 0.35, alpha: 1 - ease(0.7, 1, back) });
      }
      const fall = fallAt(after - 0.05);
      if (fall.y > -14) glass.push({ ...base, at: [fall.x, at[1] + fall.y, AWAY - 0.25 * ease(0, 0.5, after)], part: [cut - mid, 99], hinge: [PW / 2, cut - mid], roll: fall.roll, hot: 2.6 * Math.exp(-after * 1.1), hotc: tint, edge: tint, glow: 0.5, grey: 0.55 * ease(0, 0.5, after), lum: base.lum * 0.8 });
    } else glass.push(base);
    const front: Beam[] = [];
    if (fire > 0.01) front.push({ from: [-30, py(z)], to: [PAGE_W + 30, py(z)], fat: 26, tint: COLOUR.red, a: fire * 1.2, whole: 1 }, { from: [PAGE_W / 2 - PW / 2 * per - 20, py(z)], to: [PAGE_W / 2 + PW / 2 * per + 20, py(z)], fat: 7, tint: [1, 0.72, 0.7], a: fire * 1.4, whole: 1 });
    if (hit > 0.02) front.push({ from: [-60, py(cut)], to: [PAGE_W + 60, py(cut)], fat: 20 + 90 * hit, tint: [1, 0.4, 0.38], a: hit * 1.6, whole: 1 });
    // The market wakes, rushes by, and goes dark when the price is known. At the end all of it comes back.
    const rush = t < CUT - 0.2, again = t - 7.9, since = t - 0.55;
    const fly = 3 * t + 58 * Math.pow(ease(0.6, 3, t), 1.4) + 16 * Math.pow(Math.max(0, again), 1.5);
    const dark = t - (CUT - 0.22);
    world.draw({
      t, W: PAGE_W, H: PAGE_H, ratio: W / PAGE_W, F: LENS, hz: WATERLINE, fly,
      wave: again > 0 ? 46 * again + 90 * again * again : since > 0 ? 30 * since + 34 * since * since : -10,
      pulse: again > 0 ? 70 * again : rush && since > 0 ? (since * 62) % (FAR * 1.1) : -40,
      kill: again > 0 ? -10 : dark > 0 ? 26 * dark + 60 * dark * dark : -10,
      quiet: 0.2, dawn: 0.45 + 0.5 * ease(0.5, 1.4, t) * (1 - 0.72 * ease(-0.2, 0.3, after)) + 0.75 * ease(0, 1, again),
      pool: [0, AWAY - 1, (burst ? 1.6 * hit + 0.8 * ease(0.42, 0.6, after) * (1 - end) : 0.7 * fire) + 0.9 * ease(0, 1, again)], tint: again > 0 ? COLOUR.violet : after > 1.2 ? COLOUR.green.map((c, i) => mix(tint[i], c, ease(1.2, 1.7, after) * 0.6)) : tint,
      ex: 1.14 * ease(0, 0.4, t) + 1.3 * (burst ? Math.exp(-after * 10) : 0), fringe: 0.0012 + 0.012 * hit, zoom: zoomAt(t),
      shake: [Math.sin(t * 91) * 0.009 * hit, Math.sin(t * 77 + 1) * 0.007 * hit], glass, beams: [], front, sparks: true,
    });
  };

  const write = (s: string, x: number, y: number, size: number, o: { a?: number; col?: string; face?: string; weight?: number; fit?: number } = {}) => {
    const a = o.a ?? 1; if (a <= 0.003) return;
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = o.col ?? "#f6f3ff";
    const font = (z: number) => { ctx.font = `${o.weight ?? 900} ${z}px ${o.face ?? fonts.display}`; };
    font(size); if (o.fit) { const w = ctx.measureText(s).width; if (w > o.fit) font(size * o.fit / w); }
    ctx.shadowColor = "rgba(0,0,0,.72)"; ctx.shadowBlur = W * 0.024; ctx.fillText(s, x, y); ctx.restore();
  };
  const titles = (t: number) => {
    const u = W / 1080, zoom = zoomAt(t), y = (z: number) => ((py(z) / PAGE_H - 0.5) * zoom + 0.5) * H, cx = W / 2, end = 1 - ease(7.3, 7.65, t);
    const z = laserAt(t, cut), run = t < CUT + 0.02;
    // One price, riding the light down: what they ask at the top, what it sells for at the bottom.
    if (run) {
      const on = ease(0.25, 0.6, t), value = mix(f.asking, f.found, clamp((PH - z) / (PH - cut)));
      const s = value >= f.asking - 1e-6 ? f.askingText : value <= f.found + 1e-6 ? f.foundText : f.write(value);
      write(s, cx, y(z) - 34 * u, 168 * u, { a: on, fit: 900 * u });
      if (f.opening) openingLines(f.opening).forEach((line, i, all) => write(line, cx, H * 0.17 + (i - all.length + 1) * 112 * u, 118 * u, { a: 1 - ease(2.5, 2.85, t), fit: 960 * u }));
      else write(f.typed ? "The price you were told" : "What they ask", cx, y(PH) - 222 * u, 42 * u, { a: on * (1 - ease(1.0, 1.35, t)), face: fonts.text, weight: 600, col: "#d5cfe6" });
      return;
    }
    const hit = t - CUT, m = ease(1.05, 1.35, hit) * end;
    write(`${f.markup.toLocaleString("en-US")}% markup`, cx, y(cut + 0.1 + TALL) - 34 * u, 124 * u, { a: m, fit: 900 * u });
    const g = ease(1.35, 1.75, hit) * end, low = y(cut);
    write(f.foundText, cx, Math.min(low + 200 * u, y(0) - 70 * u), 190 * u, { a: g, col: "#3df0b0", fit: 860 * u });
    write(`${f.exact ? "Same product, another shop" : "Found at another shop"}. They ask ${f.askingText}`, cx, y(0) + 92 * u, 39 * u, { a: g, face: fonts.text, weight: 600, col: "#ece8f6", fit: 940 * u });
    if (f.typed) write("Asking price typed in by the person scanning", cx, y(0) + 146 * u, 30 * u, { a: g, face: fonts.text, weight: 600, col: "#d5cfe6", fit: 940 * u });
    // The last word: whose turn it is, and where.
    const e = ease(8.15, 8.55, t), e2 = ease(8.5, 8.9, t);
    write("What are you", cx, H * 0.40, 190 * u, { a: e, fit: 940 * u }); write("about to buy?", cx, H * 0.40 + 178 * u, 190 * u, { a: e, fit: 940 * u });
    write("bustedlab.com", cx, H * 0.40 + 318 * u, 92 * u, { a: e2, col: "#c9b8ff" });
  };
  const render = (t: number) => { scene(t); ctx.drawImage(stage, 0, 0, W, H); titles(t); if (t < 0.12 && !f.opening) { ctx.save(); ctx.globalAlpha = 1 - t / 0.12; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H); ctx.restore(); } };
  return {
    canvas, render, resize,
    measure: () => { const t0 = performance.now(); for (let i = 0; i < 4; i++) { render(CUT + 0.4 + i * 0.03); world.wait(); } return (performance.now() - t0) / 4; },
    dispose: world.stop,
  };
}

/** The recording a phone can put in its gallery comes first. */
export function recordingType(): string | null {
  if (typeof MediaRecorder === "undefined" || !HTMLCanvasElement.prototype.captureStream) return null;
  return ["video/mp4;codecs=avc1.64002A,mp4a.40.2", "video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find(x => MediaRecorder.isTypeSupported(x)) ?? null;
}
