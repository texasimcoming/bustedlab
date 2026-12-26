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
import type { OfferFacts } from "./offer-facts";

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

// ── IF THEY ARGUE ───────────────────────────────────────────────────────────
// What a seller says when shown a lower price is known in advance, so the
// answer is ready before they say it. Each line rests on something this scan
// read or measured, and one that would not be true is left out: where the
// seller has a point, it says so and asks what the point is worth.
export interface Counter { they: string; you: string }
export interface CounterFacts {
  /** What ties the two products, in the evidence's words ("Same printed text"). */
  tie?: string;
  /** Other shops measured to use the very same photo. */
  samePhoto?: { site: string; price: number }[];
  offers?: { asking?: OfferFacts; found?: OfferFacts };
}

const span = (d: { min: number; max: number }) => (d.min === d.max ? `${d.min} days` : `${d.min} to ${d.max} days`);

export function counters(p: MatchProof, facts: CounterFacts): Counter[] {
  const out: Counter[] = [];
  const twins = facts.samePhoto ?? [];
  const { asking, found } = facts.offers ?? {};
  if (twins.length > 0) out.push({ they: "Ours is better quality.", you: "You use the same photo they do. What is different about yours?" });
  else if (facts.tie) out.push({ they: "Ours is better quality.", you: `${facts.tie.replace(/^Same product photo$/, "Same picture")} on both. What is different about yours?` });
  if (twins.length > 1) out.push({ they: "Theirs is a fake.", you: `${twins.length} other shops sell it with that photo. All of them?` });

  if (p.delivery === "before delivery") out.push({ they: "That is without delivery.", you: `True. Does delivery cost ${p.saved}?` });
  else out.push({ they: "That is without delivery.", you: p.delivery === "free delivery" ? "It ships free." : `No, ${p.found} is with delivery.` });

  if (asking?.deliveryDays && found?.deliveryDays) {
    const [us, them] = [asking.deliveryDays, found.deliveryDays];
    if (us.max < them.max) out.push({ they: "Ours arrives sooner.", you: `It does. ${span(us)}, not ${span(them)}. Is that worth ${p.saved}?` });
    else out.push({ they: "Ours arrives sooner.", you: `They say ${span(them)}. You say ${span(us)}.` });
  }
  if (found?.returnDays) {
    if ((asking?.returnDays ?? 0) > found.returnDays) out.push({ they: "You can return ours.", you: `Theirs too, for ${found.returnDays} days.` });
    else out.push({ they: "You can return ours.", you: asking?.returnDays === found.returnDays ? `So can theirs. ${found.returnDays} days, same as you.` : `Theirs too. ${found.returnDays} days.` });
  }
  out.push({ they: "That price is old.", you: `Checked ${p.checked}.${p.link ? " Here, open it." : ""}` });
  // The question that keeps a no from ending it: they now have to name a number.
  out.push({ they: "I can't go that low.", you: "How close can you get?" });
  return out;
}
