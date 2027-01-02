/**
 * WHO IS READING, AND WHAT THE LAW IS WHERE THEY ARE.
 *
 * Two small maps the brain writes with (brain.ts). Neither guesses anything
 * about a person: no age, no gender, no income. What is known is the place the
 * words will be read in, which is the one word the funnel already keeps
 * (source.ts), and the language the phone is set to. Each place is written for
 * the way people there read, from the research in docs/AUDIENCE.md.
 */
import type { TrafficSource } from "./source.ts";

/** How people read there, as an instruction to a writer. */
const ROOMS: Record<TrafficSource, string> = {
  tiktok: "TikTok: mostly people in their teens and twenties, mid scroll, two seconds of patience. Dry and deadpan, one odd specific detail. They value honesty over jokes and think less of anyone borrowing their slang, so none of it.",
  instagram: "Instagram: people in their twenties and thirties who will put it in a story or send it to one friend. Clean, dry, quotable on its own.",
  youtube: "YouTube Shorts: a mix of ages, sound on, often watching on purpose. Plain words that say what is being shown, then the surprise.",
  x: "X: people who argue for sport and check claims. The shortest true sentence wins. Give them the number, not an adjective.",
  facebook: "Facebook: mostly people over thirty five, families, local groups. Plain and warm, no irony that could be misread, useful first and funny second.",
  whatsapp: "A WhatsApp chat: friends and family who know each other. Sounds like a message, not like a post.",
  shared: "Someone a friend just sent a card to. They are curious, not sold. Say something they will want to answer.",
  search: "Someone who searched because they are about to pay. Useful first: the point in as few words as possible, then the smile.",
  direct: "Someone who came on purpose. Dry, sharp, and particular to the product.",
  other: "A general reader. Dry, sharp, and particular to the product.",
};
export const roomFor = (source: TrafficSource | undefined): string => ROOMS[source ?? "other"];

/** The phone's first language as an English name, or "English" when it cannot be read. */
export function languageOf(acceptLanguage: string | null | undefined): string {
  const tag = /^\s*([a-z]{2,3})(?:-[A-Za-z]{2,4})*/.exec(acceptLanguage || "")?.[1] ?? "en";
  try {
    const name = new Intl.DisplayNames(["en"], { type: "language" }).of(tag);
    return name && name.toLowerCase() !== tag ? name : "English";
  } catch {
    return "English";
  }
}

/**
 * What a shop there owes every buyer anyway. It answers the seller who offers
 * the law as a favour ("we give two years of warranty"). Checked on
 * 26 December 2026 against the official pages listed in docs/AUDIENCE.md.
 * Keyed by the money the seller asks in, so only where that names one legal
 * area. In a shop, the online right to change your mind does not exist.
 */
const EU = {
  guarantee: "In the EU every shop owes a 2 year legal guarantee on goods, at no cost, so that alone is not an extra",
  online: "In the EU goods bought online can be sent back within 14 days of delivery without a reason, with exceptions such as opened sealed goods",
  sale: "In the EU an announced discount must be counted from the lowest price that shop itself asked in at least the 30 days before",
};
const LAW: Record<string, { always: string[]; online: string[]; numbers: number[] }> = {
  EUR: { always: [EU.guarantee, EU.sale], online: [EU.online], numbers: [2, 14, 30] },
  GBP: { always: [], online: ["In the UK an online order can be cancelled up to 14 days after delivery without a reason, with exceptions such as unsealed hygiene goods"], numbers: [14] },
};
export function lawIn(currency: string, inShop = false): { lines: string[]; numbers: number[] } {
  const law = LAW[currency];
  return law ? { lines: [...law.always, ...(inShop ? [] : law.online)], numbers: law.numbers } : { lines: [], numbers: [] };
}
