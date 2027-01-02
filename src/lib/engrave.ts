/**
 * Engraving: a photo cut into lines, the way a banknote's portrait is.
 *
 * Numbers in, numbers out, so the card on the screen (card-face.ts, a canvas)
 * and the link preview (card-preview.ts, on the server) are cut by the same
 * hand.
 */
export type Ink = [number, number, number];
export interface Tone { ink: Float32Array; relief: Float32Array; w: number; h: number }
/** The size a photo is read at before it is engraved: this many pixels wide. */
export const READ_AT = 360;

/** Light and dark of a picture (four numbers a pixel), evened out so a white product on white still has a shape. 0 is paper, 1 is full ink. */
export function tone(d: Uint8ClampedArray | Uint8Array, aw: number, ah: number): Tone {
  const n = aw * ah, L = new Float32Array(n);
  for (let i = 0; i < n; i++) L[i] = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) / 255;
  const blur = (src: Float32Array, r: number) => {
    const t = new Float32Array(n), o = new Float32Array(n);
    for (let pass = 0; pass < 2; pass++) {
      const from = pass ? o : src;
      for (let j = 0; j < ah; j++) { let s = 0, m = 0; for (let i = -r; i < aw; i++) { if (i + r < aw) { s += from[j * aw + i + r]; m++; } if (i - r - 1 >= 0) { s -= from[j * aw + i - r - 1]; m--; } if (i >= 0) t[j * aw + i] = s / m; } }
      for (let i = 0; i < aw; i++) { let s = 0, m = 0; for (let j = -r; j < ah; j++) { if (j + r < ah) { s += t[(j + r) * aw + i]; m++; } if (j - r - 1 >= 0) { s -= t[(j - r - 1) * aw + i]; m--; } if (j >= 0) o[j * aw + i] = s / m; } }
    }
    return o;
  };
  const sorted = Float32Array.from(L).sort(), lo = sorted[Math.floor(n * 0.02)], hi = sorted[Math.floor(n * 0.98)], span = Math.max(0.12, hi - lo);
  for (let i = 0; i < n; i++) L[i] = Math.min(1, Math.max(0, (L[i] - lo) / span));
  const near = blur(L, 2), wide = blur(L, 16), ink = new Float32Array(n);
  for (let j = 0; j < ah; j++) for (let i = 0; i < aw; i++) {
    const k = j * aw + i, a = near[k - (i ? 1 : 0)], b = near[k + (i < aw - 1 ? 1 : 0)], e = near[k - (j ? aw : 0)], f = near[k + (j < ah - 1 ? aw : 0)];
    const edge = Math.hypot(b - a, f - e), local = L[k] - wide[k];
    ink[k] = Math.min(1, Math.max(0, 1 - Math.pow(L[k], 0.82) - local * 0.9 + edge * 2.6 - 0.05));
  }
  return { ink: blur(ink, 1), relief: near, w: aw, h: ah };
}

/** The first `rows` rows of a W by H picture, as an engraver would cut them: waved lines that swell in the dark and thin out in the light, crossed where it is darkest. */
export function engrave(t: Tone, d: Uint8ClampedArray | Uint8Array, W: number, H: number, rows: number, ground: Ink, line: Ink, scale: number): void {
  const pitch = 5.6 * scale, soft = 1.1, cs = Math.cos(0.3), sn = Math.sin(0.3), c2 = Math.cos(-0.62), s2 = Math.sin(-0.62);
  const at = (a: Float32Array, u: number, v: number) => {
    const fx = Math.min(t.w - 1.001, Math.max(0, u * t.w - 0.5)), fy = Math.min(t.h - 1.001, Math.max(0, v * t.h - 0.5)), i = fx | 0, j = fy | 0, p = fx - i, q = fy - j, k = j * t.w + i;
    return (a[k] * (1 - p) + a[k + 1] * p) * (1 - q) + (a[k + t.w] * (1 - p) + a[k + t.w + 1] * p) * q;
  };
  const stroke = (v: number, width: number) => { const f = Math.abs((v / pitch) - Math.round(v / pitch)) * pitch; return Math.min(1, Math.max(0, (width / 2 - f) / soft + 0.5)); };
  for (let j = 0; j < rows; j++) for (let i = 0; i < W; i++) {
    const u = (i + 0.5) / W, v = (j + 0.5) / H, dark = at(t.ink, u, v), rise = at(t.relief, u, v);
    const wave = Math.sin(i / (58 * scale)) * 3.2 * scale + Math.sin(i / (171 * scale) + 1.3) * 6 * scale;
    const a = stroke(i * sn + j * cs + wave + rise * pitch * 1.15, 0.36 * scale + Math.pow(dark, 0.9) * pitch * 0.74);
    const b = dark > 0.55 ? stroke(i * s2 + j * c2 - wave, (dark - 0.55) * pitch * 1.3) : 0;
    const k = (j * W + i) * 4, m = Math.max(a, b);
    for (let n = 0; n < 3; n++) d[k + n] = ground[n] + (line[n] - ground[n]) * m;
    d[k + 3] = 255;
  }
}

