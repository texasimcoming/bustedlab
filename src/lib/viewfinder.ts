/**
 * What the viewfinder can honestly say about the picture in front of it.
 *
 * Everything runs on the phone, on a small copy of the live frame. Nothing is
 * sent anywhere until the photo is taken and a scan is started.
 */
export type Reading = "waking" | "dark" | "moving" | "soft" | "good";

/** Measured on phone footage; brightness and movement are out of 255. */
const DARK = 34;
const MOVING = 9;
const SOFT = 28;
const SIDE = 128;

export interface Frame { light: number; change: number; detail: number }

/** Brightness, change since the last frame, and fine detail (the variance of the Laplacian, a standard focus measure). */
export function measure(now: Uint8Array, before: Uint8Array | null, side: number): Frame {
  let sum = 0, moved = 0;
  for (let i = 0; i < now.length; i++) {
    sum += now[i];
    if (before) moved += Math.abs(now[i] - before[i]);
  }
  let total = 0, squares = 0, n = 0;
  for (let y = 1; y < side - 1; y++) {
    for (let x = 1; x < side - 1; x++) {
      const i = y * side + x;
      const edge = 4 * now[i] - now[i - 1] - now[i + 1] - now[i - side] - now[i + side];
      total += edge; squares += edge * edge; n++;
    }
  }
  const mean = total / n;
  return { light: sum / now.length, change: before ? moved / now.length : 255, detail: squares / n - mean * mean };
}

export function judge(f: Frame): Reading {
  if (f.light < DARK) return "dark";
  if (f.change > MOVING) return "moving";
  return f.detail < SOFT ? "soft" : "good";
}

/** Reads one frame at a time, and changes its mind only when two in a row agree, so the words do not flicker. */
export function readFrame(): (video: HTMLVideoElement) => Reading {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIDE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let before: Uint8Array | null = null;
  let last: Reading = "waking", said: Reading = "waking";
  return (video) => {
    if (!ctx || !video.videoWidth) return said;
    // The middle of the frame, where the product is.
    const take = Math.min(video.videoWidth, video.videoHeight) * 0.5;
    ctx.drawImage(video, (video.videoWidth - take) / 2, (video.videoHeight - take) / 2, take, take, 0, 0, SIDE, SIDE);
    const { data } = ctx.getImageData(0, 0, SIDE, SIDE);
    const grey = new Uint8Array(SIDE * SIDE);
    for (let i = 0; i < grey.length; i++) grey[i] = (data[i * 4] * 77 + data[i * 4 + 1] * 150 + data[i * 4 + 2] * 29) >> 8;
    const next = judge(measure(grey, before, SIDE));
    before = grey;
    if (next === last) said = next;
    last = next;
    return said;
  };
}

/** Marks for a ruler as tall as the price: round amounts, about ten of them, every fifth one named. */
export function closest(price: number): { at: number; label: string; long: boolean }[] {
  if (!(price > 0)) return [];
  const rough = price / 12, ten = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((n) => n * ten).find((n) => n >= rough) ?? 10 * ten;
  return Array.from({ length: Math.floor(price / step) }, (_, i) => ({ v: (i + 1) * step, long: i % 5 === 4 }))
    .filter((m) => m.v < price * 0.985)
    .map((m) => ({ at: m.v / price, label: m.long ? String(Number(m.v.toFixed(2))) : "", long: m.long }));
}

export const CURRENCIES = [
  { code: "USD", symbol: "$" }, { code: "EUR", symbol: "€" }, { code: "GBP", symbol: "£" }, { code: "CAD", symbol: "C$" }, { code: "AUD", symbol: "A$" },
] as const;

export const nextCurrency = (code: string): string => CURRENCIES[(CURRENCIES.findIndex((c) => c.code === code) + 1) % CURRENCIES.length].code;

/** The money used where this phone says it is, so most people never touch it. */
export function currencyHere(): string {
  const region = typeof navigator === "undefined" ? "" : new Intl.Locale(navigator.language || "en-US").region ?? "";
  if (region === "GB") return "GBP";
  if (region === "CA") return "CAD";
  if (region === "AU") return "AUD";
  return /^(AT|BE|BG|HR|CY|DE|EE|ES|FI|FR|GR|IE|IT|LT|LU|LV|MT|NL|PT|SI|SK)$/.test(region) ? "EUR" : "USD";
}
