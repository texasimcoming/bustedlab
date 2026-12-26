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

/** What each money is written with. Anything not here is written with its code: "MAD 299". */
const SYMBOLS: Record<string, string> = { USD: "$", EUR: "€", GBP: "£", CAD: "C$", AUD: "A$", NZD: "NZ$", INR: "₹", JPY: "¥" };
export const symbolOf = (code: string): string => SYMBOLS[code] ?? `${code} `;

const EURO = "AT BE BG HR CY DE EE ES FI FR GR IE IT LT LU LV MT NL PT SI SK";
const MONEY: Record<string, string> = {
  ...Object.fromEntries(EURO.split(" ").map((region) => [region, "EUR"])),
  GB: "GBP", CA: "CAD", AU: "AUD", NZ: "NZD", CH: "CHF", SE: "SEK", NO: "NOK", DK: "DKK", PL: "PLN", CZ: "CZK", HU: "HUF", RO: "RON",
  TR: "TRY", UA: "UAH", MA: "MAD", DZ: "DZD", TN: "TND", EG: "EGP", ZA: "ZAR", NG: "NGN", KE: "KES", GH: "GHS", AE: "AED", SA: "SAR",
  QA: "QAR", KW: "KWD", IL: "ILS", IN: "INR", PK: "PKR", BD: "BDT", JP: "JPY", KR: "KRW", CN: "CNY", HK: "HKD", TW: "TWD", SG: "SGD",
  MY: "MYR", TH: "THB", ID: "IDR", PH: "PHP", VN: "VND", MX: "MXN", BR: "BRL", AR: "ARS", CL: "CLP", CO: "COP", PE: "PEN",
};
// Where the clock says the phone is. The language says less: a great many
// phones outside the US are set to American English.
const ZONES: Record<string, string> = {
  "Europe/London": "GB", "Europe/Zurich": "CH", "Europe/Stockholm": "SE", "Europe/Oslo": "NO", "Europe/Copenhagen": "DK", "Europe/Warsaw": "PL",
  "Europe/Prague": "CZ", "Europe/Budapest": "HU", "Europe/Bucharest": "RO", "Europe/Istanbul": "TR", "Europe/Kiev": "UA", "Europe/Kyiv": "UA",
  "Europe/Paris": "FR", "Europe/Berlin": "DE", "Europe/Madrid": "ES", "Atlantic/Canary": "ES", "Europe/Rome": "IT", "Europe/Amsterdam": "NL",
  "Europe/Brussels": "BE", "Europe/Vienna": "AT", "Europe/Lisbon": "PT", "Europe/Dublin": "IE", "Europe/Athens": "GR", "Europe/Helsinki": "FI",
  "Europe/Bratislava": "SK", "Europe/Ljubljana": "SI", "Europe/Zagreb": "HR", "Europe/Sofia": "BG", "Europe/Riga": "LV", "Europe/Vilnius": "LT",
  "Europe/Tallinn": "EE", "Europe/Luxembourg": "LU", "Europe/Malta": "MT", "Asia/Nicosia": "CY",
  "Africa/Casablanca": "MA", "Africa/Algiers": "DZ", "Africa/Tunis": "TN", "Africa/Cairo": "EG", "Africa/Johannesburg": "ZA", "Africa/Lagos": "NG",
  "Africa/Nairobi": "KE", "Africa/Accra": "GH", "Asia/Dubai": "AE", "Asia/Riyadh": "SA", "Asia/Qatar": "QA", "Asia/Kuwait": "KW", "Asia/Jerusalem": "IL",
  "Asia/Kolkata": "IN", "Asia/Calcutta": "IN", "Asia/Karachi": "PK", "Asia/Dhaka": "BD", "Asia/Tokyo": "JP", "Asia/Seoul": "KR", "Asia/Shanghai": "CN",
  "Asia/Hong_Kong": "HK", "Asia/Taipei": "TW", "Asia/Singapore": "SG", "Asia/Kuala_Lumpur": "MY", "Asia/Bangkok": "TH", "Asia/Jakarta": "ID",
  "Asia/Manila": "PH", "Asia/Ho_Chi_Minh": "VN", "Asia/Saigon": "VN", "Pacific/Auckland": "NZ",
  "America/Toronto": "CA", "America/Vancouver": "CA", "America/Edmonton": "CA", "America/Winnipeg": "CA", "America/Halifax": "CA",
  "America/Regina": "CA", "America/St_Johns": "CA", "America/Mexico_City": "MX", "America/Monterrey": "MX", "America/Tijuana": "MX", "America/Cancun": "MX",
  "America/Sao_Paulo": "BR", "America/Bogota": "CO", "America/Lima": "PE", "America/Santiago": "CL", "America/Argentina/Buenos_Aires": "AR", "America/Buenos_Aires": "AR",
};

/** The money used where a phone with this clock and language is; dollars when neither says. */
export function currencyFor(zone: string, language: string): string {
  let region = ZONES[zone] ?? (zone.startsWith("Australia/") ? "AU" : "");
  // Some builds report a language no standard allows ("en-US@posix").
  if (!region) try { region = new Intl.Locale(language).region ?? ""; } catch { /* dollars */ }
  return MONEY[region] ?? "USD";
}

/** This phone's own money, so most people never touch it. */
export function currencyHere(): string {
  if (typeof navigator === "undefined") return "USD";
  let zone = "";
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { /* the language, then */ }
  return currencyFor(zone, navigator.language || "en-US");
}

/** The next money a tap offers: this phone's own, then the big ones. */
export function nextCurrency(code: string, here = currencyHere()): string {
  const offered = [...new Set([here, "USD", "EUR", "GBP", "CAD", "AUD"])];
  return offered[(offered.indexOf(code) + 1) % offered.length];
}

/** What a price field takes. Eight figures, because 299,000 rupiah is an ordinary price. */
export const typedPrice = (text: string): boolean => /^\d{0,8}(\.\d{0,2})?$/.test(text);
