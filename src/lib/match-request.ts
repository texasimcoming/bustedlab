/**
 * What a shopper can hold up to a seller, or send them: the same thing, what
 * it costs elsewhere, where, and when that was checked.
 *
 * It goes in front of a stranger with a business to defend, so it is stricter
 * than the card. Only an exact match counts: "looks the same" is an argument,
 * not a proof. Only an ordinary shop counts, because nobody can match a
 * factory's price for five hundred pieces. And it is written in the money the
 * seller asks in.
 */
import { formatOriginalPrice, sourceLabel } from "./verdict-copy.ts";

export interface MatchProof {
  title: string; image: string; shop: string; link: string;
  /** Prices as text, in the seller's own currency. */
  asking: string; found: string; saved: string;
  delivery: "delivery included" | "free delivery" | "before delivery";
  /** "26 Dec 2026, 14:19 UTC" */
  checked: string;
}

export interface MatchInput {
  mode: string; verdict: string; matchConfidence: string;
  title: string; image?: string; platform?: string; link?: string; linkIsDirect?: boolean;
  /** In dollars. */
  asking: number; found: number;
  original?: { amount: number; currency: string };
  deliveryFee?: number;
  at: number;
}

/** The proof, or null when there is nothing fair to ask. */
export function matchProof(input: MatchInput): MatchProof | null {
  const { asking, found, original } = input;
  if (input.mode !== "VERDICT" || input.matchConfidence !== "exact" || input.verdict === "FAIR") return null;
  if (!(found > 0) || !(asking > found) || !input.platform || sourceLabel(input.platform) !== "Sells for") return null;
  // The found price in the money the seller asked in, at the same rate.
  const local = original ? original.amount / asking : 1;
  const money = (usd: number) => formatOriginalPrice({ amount: usd * local, currency: original?.currency ?? "USD" });
  const day = new Date(input.at);
  return {
    title: input.title, image: input.image || "", shop: input.platform, link: input.linkIsDirect === false ? "" : input.link || "",
    asking: original ? formatOriginalPrice(original) : money(asking), found: money(found), saved: money(asking - found),
    delivery: input.deliveryFee === undefined ? "before delivery" : input.deliveryFee === 0 ? "free delivery" : "delivery included",
    checked: `${day.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}, ${day.toISOString().slice(11, 16)} UTC`,
  };
}

/** The message for a shop that is only a website. The person sends it as their own, so it reads like one. */
export function matchRequest(p: MatchProof): string {
  return `Hi, I want to buy the ${p.title} you have for ${p.asking}. The same one is ${p.found} at ${p.shop} (${p.delivery}).${p.link ? ` ${p.link}` : ""}\n\nCan you match that price? I would rather buy it from you.`;
}

/**
 * One comment for the place the product was seen, posted by the person who
 * scanned it, for whoever reads it next. Two prices and where they came from:
 * no shop is named and nobody is accused of anything. No link either, because
 * a comment with one is often hidden; the name is what a reader looks up.
 * Several wordings, so ten people under one ad do not post the same line.
 */
export const COMMENT_LIMIT = 150; // the shortest box it has to fit
export function warnComment(p: MatchProof, seed = 0): string {
  const ship = { "before delivery": "before shipping", "free delivery": "free shipping", "delivery included": "shipping included" }[p.delivery];
  const lines = [
    `Same one is ${p.found} at another shop (${ship}). Here it is ${p.asking}. BustedLab found it.`,
    `Scanned this with BustedLab. ${p.asking} here, ${p.found} at another shop (${ship}). Same product.`,
    `${p.saved} more than the same one at another shop (${p.found}, ${ship}). BustedLab shows both.`,
    `What does the extra ${p.saved} buy? Same one is ${p.found} at another shop, ${ship}. Checked on BustedLab.`,
    `Before you pay ${p.asking}: the same one is ${p.found} at another shop (${ship}). BustedLab it.`,
  ];
  return lines[Math.abs(Math.trunc(seed)) % lines.length];
}
