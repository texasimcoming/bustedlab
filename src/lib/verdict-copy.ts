/**
 * The words on the verdict card and in its share caption.
 *
 * Kept apart from the card component so every line can be checked by
 * scripts/check-content.mjs: the pools below are combined per scan, and a
 * claim the product cannot back only has to appear in one combination to be
 * printed on somebody's card.
 */

import { pickRemark, type VoiceFacts } from "./verdict-voice.ts";

/** What the copy needs from a scan. VerdictCard's VerdictData satisfies it. */
export interface CopyInput extends VoiceFacts {
  /** The line chosen when the scan was answered. A record from before that has none. */
  remark?: string;
}

/** The line on the card (src/lib/verdict-voice.ts): the one the scan was given, or the same choice made from its own numbers. */
export function cardLine(data: CopyInput): string {
  return data.remark || pickRemark(data).say;
}

// ── THE EVIDENCE STRIP ──
//
// The small label under the product photo, and the line under the strip. The
// label names the kind of match and nothing more: it never says confirmed or
// verified, on any card. On a closest match the line under it says "Exact item
// not confirmed". A closest match can still be an exact match (the visitor
// asked "where is it cheapest?" rather than for a verdict), and then it says so
// on both lines.
type CardMode = "VERDICT" | "FINDER" | "UNRESOLVED";
type MatchConfidence = "exact" | "likely" | "unverified";

export function plateLabel(_mode: CardMode, confidence: MatchConfidence): string {
  if (confidence === "exact") return "EXACT MATCH";
  return confidence === "likely" ? "VISUAL MATCH" : "LOOKALIKE";
}

export function evidenceNote(mode: CardMode, confidence: MatchConfidence): string {
  if (mode === "VERDICT") return "Market analysis based on publicly available listings for the identified product.";
  if (confidence === "exact") return "Market analysis based on publicly available listings for the identified product.";
  return "Market analysis based on publicly available listings for a visually similar product. Exact item not confirmed.";
}

// Where a factory or a wholesaler lists. Anywhere else the price is another
// shop's, and calling that "wholesale" is a claim the seller could disprove.
const WHOLESALE_SITES = /alibaba|aliexpress|1688|dhgate|made-in-china|global ?sources|wholesale/i;

/** The label over the source price on a verdict card. */
export function sourceLabel(platform: string | undefined): string {
  return WHOLESALE_SITES.test(platform || "") ? "Wholesale from" : "Sells for";
}

/**
 * The caption that travels with a shared card. The dollar figure leads because
 * "$47.10 above market" is a number a person feels and "412% markup" is a
 * statistic. Then a question, because people repost what they can disagree
 * with: the link opens the permanent record, where they can vote on it, so
 * the vote is only offered when there is one.
 */
export function shareCaption(input: {
  mode: "VERDICT" | "FINDER" | "UNRESOLVED";
  savings: number;
  markup: number;
  wholesalePrice: number;
  hasPermalink: boolean;
  /** FAIR is good news and reads as it. */
  verdict?: string;
  /** A visual match is not called the same product. */
  exact?: boolean;
}): string {
  if (input.mode === "VERDICT") {
    const gap = `$${input.savings.toFixed(2)}`;
    const vote = input.hasPermalink ? " Vote here:" : "";
    if (input.verdict === "FAIR") {
      return ["Checked it before buying. Fair price, for once.", "Ran it through BustedLab hoping for a scandal. It is a fair price.", "An honest price. I had to show somebody."][Math.abs(input.markup) % 3];
    }
    const it = input.exact === false ? "Same look" : "Same product";
    const lines = [
      `${gap} more than another shop asks for this. Worth it, or a rip-off?${vote}`,
      `${it}, ${input.markup}% more. Would you pay it?${vote}`,
      `I nearly paid ${gap} too much for this. Would you have noticed?${vote}`,
      `Somebody explain the extra ${gap}. Worth it, or a rip-off?${vote}`,
      `${gap} above the other price, ${it.toLowerCase()}. Am I wrong to be annoyed?${vote}`,
      `Guess which shop I am not buying this from. ${gap} apart. Would you pay it?${vote}`,
    ];
    return lines[Math.abs(Math.round(input.savings * 100) + input.markup) % lines.length];
  }
  return `Ran this through BustedLab. Closest listing found: $${input.wholesalePrice.toFixed(2)}.`;
}

/**
 * An asking price in the currency the seller showed it in, for the line that
 * sits beside its US-dollar conversion: "€49.99", "£8.50", "MAD 299.00".
 */
export function formatOriginalPrice(original: { amount: number; currency: string }): string {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: original.currency, currencyDisplay: "symbol" }).format(original.amount);
  } catch {
    return `${original.amount.toFixed(2)} ${original.currency}`;
  }
}

/** The plain-words note under a card whose asking price was converted. */
export function conversionNote(original: { amount: number; currency: string; asOf: string }): string {
  const day = new Date(`${original.asOf}T00:00:00Z`);
  const when = Number.isNaN(day.getTime())
    ? original.asOf
    : day.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  return `Asking price shown as ${formatOriginalPrice(original)}, converted to US dollars at the ${when} rate. Prices on this card are in USD.`;
}

