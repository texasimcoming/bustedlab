import type { Finish } from "@/components/CardFinish";
import type { VerdictData } from "@/components/VerdictCard";
import type { FaceFacts } from "@/lib/card-face";
import { UNRESOLVED_CONFIG, VERDICT_CONFIG } from "@/lib/verdict-card";
import { cardLine, formatOriginalPrice, plateLabel, sourceLabel } from "@/lib/verdict-copy";

/** What a card says, worked out once for the screen, the saved picture, the print and the link preview. */
export const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2 Jan 2027, 18:06 UTC", read in UTC as labelled and not in the phone's own time. */
export function stampOf(at: number | undefined): string {
  if (at === undefined) return "";
  const d = new Date(at), two = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${two(d.getUTCHours())}:${two(d.getUTCMinutes())} UTC`;
}

export const paletteOf = (data: VerdictData) => data.mode === "UNRESOLVED" ? UNRESOLVED_CONFIG : VERDICT_CONFIG[data.mode === "VERDICT" ? data.verdict : "UNVERIFIED"];

export function cardFacts(data: VerdictData, finish: Finish): FaceFacts {
  const cfg = paletteOf(data), none = data.mode === "UNRESOLVED", finder = data.mode === "FINDER", fair = data.mode === "VERDICT" && data.verdict === "FAIR";
  const base = { word: cfg.label, field: cfg.field, ink: cfg.ink, black: finish === "black" && !none, stamp: data.isDemo ? "EXAMPLE" : stampOf(data.recordedAt), title: data.productTitle };
  if (none) return { ...base, kept: 1, blank: true, line: "We could not prove what this is, so we show no price.", seed: Math.round((data.recordedAt ?? 0) / 1000) };
  // A seller who asks in another currency is quoted in it; the figure under it
  // is in dollars, like every other figure on the card. A price nobody could
  // read is marked, on the card itself: the card travels.
  const ask = `They ask${data.retailOriginal ? ` ${formatOriginalPrice(data.retailOriginal)}` : ""}${data.priceTyped ? " (typed in)" : ""}`;
  return {
    ...base,
    kept: finder || fair || !(data.retailPrice > 0) ? 1 : Math.max(0.03, Math.min(1, data.wholesalePrice / data.retailPrice)),
    asking: finder ? undefined : { label: ask, text: usd(data.retailPrice), struck: !fair },
    found: { label: finder ? "Cheapest price found" : sourceLabel(data.platform), text: usd(data.wholesalePrice) },
    pair: finder ? undefined : [`${data.markup > 9999 ? "9,999+" : data.markup.toLocaleString("en-US")}% markup`, fair ? `${usd(data.savings)} apart` : `Save ${usd(data.savings)}`],
    line: cardLine(data),
    plate: plateLabel(data.mode, data.matchConfidence),
    note: finder && data.matchConfidence !== "exact" ? "Exact item not confirmed" : undefined,
    seed: Math.round(data.retailPrice * 100) * 7919 + Math.round(data.wholesalePrice * 100),
  };
}

/** The same card in words, for anyone who hears the page instead of seeing it. */
export function cardInWords(data: VerdictData): string {
  const f = cardFacts(data, "color");
  return [f.word, data.productTitle, f.asking && `${f.asking.label} ${f.asking.text}`, f.found && `${f.found.label} ${f.found.text}`, ...(f.pair ?? []), f.line, f.plate, f.note, f.stamp, data.scanId].filter(Boolean).join(". ").replace(/([.?!])\. /g, "$1 ");
}
