import type { Finish } from "@/components/CardFinish";
import type { VerdictData } from "@/components/VerdictCard";

/**
 * YOUR CARDS: every card a person was given, kept on their own device.
 *
 * A verdict is worth more when it joins the others: the shelf fills, and the
 * total under it is money they now know not to pay. Nothing here is counted,
 * sent or seen by us. The list lives in this browser and goes when they say so.
 */
const KEY = "bl-cards";
const MOST = 24;

export interface KeptCard { data: VerdictData; finish: Finish }

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
const isCard = (c: unknown): c is KeptCard => {
  const k = c as KeptCard | null, d = k?.data;
  return !!d && (k.finish === "color" || k.finish === "black") && (d.mode === "VERDICT" || d.mode === "FINDER") && typeof d.productTitle === "string" && num(d.retailPrice) && num(d.wholesalePrice) && num(d.markup) && num(d.savings) && num(d.recordedAt);
};

/** What is stored, or nothing if it is not ours: a page never trusts what it finds in storage. */
export function readCards(raw: string | null): KeptCard[] {
  try {
    const list: unknown = JSON.parse(raw || "[]");
    return Array.isArray(list) ? list.filter(isCard).slice(0, MOST) : [];
  } catch {
    return [];
  }
}

const same = (a: VerdictData, b: VerdictData) => (!!a.scanId && a.scanId === b.scanId) || (a.recordedAt === b.recordedAt) ||
  (a.productTitle === b.productTitle && a.retailPrice === b.retailPrice && a.wholesalePrice === b.wholesalePrice);

/** The newest first, each product once, and no card for a scan that proved nothing. */
export function addCard(list: KeptCard[], data: VerdictData, finish: Finish): KeptCard[] {
  if (data.mode === "UNRESOLVED" || data.isDemo) return list;
  return [{ data, finish }, ...list.filter((c) => !same(c.data, data))].slice(0, MOST);
}

/** What they were asked for above the going price, over every card that says so. A fair price adds nothing. */
export const keptTotal = (list: KeptCard[]): number =>
  Math.round(list.reduce((sum, { data: d }) => sum + (d.mode === "VERDICT" && d.verdict !== "FAIR" ? d.savings : 0), 0) * 100) / 100;

// ── The browser's side. ──
const NONE: KeptCard[] = [];
let raw: string | null = null, cards: KeptCard[] = NONE;
const hears = new Set<() => void>();

export function myCards(): KeptCard[] {
  try {
    const now = localStorage.getItem(KEY);
    if (now !== raw) { raw = now; cards = readCards(now); }
    return cards;
  } catch {
    return NONE;
  }
}
export const noCards = () => NONE;
export function onCards(hear: () => void) {
  hears.add(hear); window.addEventListener("storage", hear);
  return () => { hears.delete(hear); window.removeEventListener("storage", hear); };
}
export function keepCard(data: VerdictData, finish: Finish) {
  try { localStorage.setItem(KEY, JSON.stringify(addCard(myCards(), data, finish))); } catch { /* a private window, or a full one: the card is still on the screen */ }
  hears.forEach((h) => h());
}
export function forgetCards() {
  try { localStorage.removeItem(KEY); } catch { /* nothing was kept */ }
  hears.forEach((h) => h());
}
