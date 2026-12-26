/**
 * MATCH GUARDS: what the gate's "exact" and "likely" must also survive.
 *
 * The gate is a model looking at pictures, and the production evaluation
 * caught it calling lookalikes the product: a Cuernos Chuecos hat for a
 * Yellowstone one, a Cult Flex massage gun for a Flowlife Flowgun Air, a
 * single replacement earbud for a pair of AirPods. Every one of those came
 * with its reason written next to it, and the reasons were shape and colour.
 * These rules are applied to every answer after the model gives it, in
 * code, so they hold whatever the model says:
 *
 *   brand_veto       a brand was read off the photo and the listing does not
 *                    carry it (title, seller or link): never exact or likely.
 *   no_brand_likely  no brand was read off the photo: only "exact" counts,
 *                    and "likely" is an honest lookalike.
 *   part_listing     the listing sells a piece, a part or an accessory (one
 *                    earbud, the case only, a replacement part, for parts)
 *                    and the photo's read does not say it shows one: never
 *                    exact or likely.
 *   no_tie           the gate named nothing that ties the photo to the
 *                    listing (a logo, printed text, a distinctive part, the
 *                    identical product photo): never exact or likely.
 *   not_for_sale     the gate's own reason says the page sells nothing (an
 *                    article, a blog post, a review page, "not a product
 *                    listing"): never exact or likely, whatever it answered.
 *                    The replay in run 6 caught it answering "exact" on a
 *                    health-site article while writing exactly that.
 *   collection_page  the listing's link is a collection, category or brand
 *                    page (".../collections/new-arrivals", ".../category/...")
 *                    with no product in its path: a page of many products is
 *                    not this one, however alike the photos. Run 10 caught the
 *                    gate answering "exact" on Stanley's "New Arrivals" page.
 *   model_missing    a brand was read, the read names a model (OLED, Pro,
 *                    Max, a model code like RB2132) and the listing does not:
 *                    never exact or likely. A plain "Nintendo Switch" listing
 *                    is not the Switch OLED in the photo.
 *
 * A guarded answer becomes "similar", which is what the engine already does
 * with a lookalike: it can still be shown, labelled for what it is, and it
 * never carries a markup verdict. scripts/check-match-guards.mjs runs these
 * same functions over every stored labelled result.
 *
 * Zero imports, like gate-prompt.ts, so that check runs the shipped rules.
 */
export type GateMatch = "exact" | "likely" | "similar" | "different";

/** What ties a candidate to the photo, as the gate names it. See buildBatchPrompt. */
export const TIE_KINDS = ["logo", "text", "part", "photo", "none"] as const;
export type TieKind = (typeof TIE_KINDS)[number];

export type GuardName = "brand_veto" | "no_brand_likely" | "model_missing" | "part_listing" | "no_tie" | "not_for_sale" | "collection_page";

export interface GuardCandidate {
  title: string;
  source?: string;
  link?: string;
}

/**
 * What the first read saw on the photo. `brand` is undefined when there was
 * no first read at all (a link scan reads the page, not a photo): the two
 * brand rules then have nothing to compare and do not apply.
 */
export interface GuardRead {
  brand?: string;
  productName?: string;
}

export interface GuardAnswer {
  match: GateMatch;
  /** The gate's tie. Undefined only for answers recorded before the gate named one. */
  tie?: string;
  /** The gate's own reason for its answer. */
  why?: string;
}

const fold = (text: string): string =>
  String(text || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
const squash = (text: string): string => fold(text).replace(/[^a-z0-9]/g, "");
const words = (text: string): string[] => fold(text).split(/[^a-z0-9]+/).filter(Boolean);

// Words a brand name can start with that say nothing about the brand.
const BRAND_FILLER = new Set(["the", "by", "and", "les", "der", "die", "das", "los", "las"]);

/**
 * Whether a listing carries the brand read off the photo. Compared without
 * spaces, case, accents or punctuation, so "Ray-Ban", "RayBan" and "ray ban"
 * agree; a brand read with a suffix ("Stanley 1913") is also carried by its
 * first word. Short brands ("LG", "HP") must be a whole word, so "lg" is not
 * found inside "bulgaria".
 */
export function carriesBrand(brand: string, candidate: GuardCandidate): boolean {
  const wanted = squash(brand);
  if (!wanted) return true;
  const text = `${candidate.title || ""} ${candidate.source || ""} ${linkWords(candidate.link || "")}`;
  const tokens = new Set(words(text));
  if (wanted.length <= 3) return tokens.has(wanted);
  if (squash(text).includes(wanted)) return true;
  const first = words(brand).find(w => !BRAND_FILLER.has(w)) || "";
  return first.length >= 4 && tokens.has(first);
}

/** A link's host and path as words: "stanley1913.com/products/quencher" carries "stanley". */
function linkWords(link: string): string {
  try {
    const url = new URL(link);
    return `${url.hostname} ${decodeURIComponent(url.pathname)}`;
  } catch {
    return "";
  }
}

// A listing for a piece of a product, a part of it, or something sold for it.
const PART_WORDS = "case|box|charger|lid|strap|band|cable|cover|remote|dock|stand|base|tips?|cushions?|pads?|refills?|filters?|heads?";
const PIECE = /\b(left|right)\b[^|()]{0,30}\bonly\b|\bonly\b[^|()]{0,12}\b(left|right)\b|\b(left|right|single|one)\s+(side\s+|ear\s+)?(airpods?|ear\s?buds?|buds?|earphones?|headphones?)\b/;
const PART_ONLY = new RegExp(`\\b(${PART_WORDS})\\s+only\\b`);
const SPARE = /\breplacement\b|\bfor parts\b|\bparts only\b|\bempty box\b|\bnot working\b/;

/**
 * Whether a listing sells a piece or a part of a product rather than the
 * product the photo shows. A photo that is itself of the piece or the part
 * (its read names it among its first words: "left AirPods Pro earbud",
 * "charging case for AirPods Pro", "replacement brush head") exempts it.
 */
export function isPartListing(candidate: GuardCandidate, read: GuardRead): boolean {
  const title = fold(candidate.title || "");
  const shown = fold(read.productName || "");
  const lead = shown.split(/[^a-z0-9]+/).filter(Boolean).slice(0, 4).join(" ");
  if (PIECE.test(title) && !/\b(left|right|single|one)\b/.test(lead)) return true;
  const part = title.match(PART_ONLY)?.[1];
  if (part && !new RegExp(`\\b${part}\\b`).test(lead)) return true;
  if (SPARE.test(title) && !/\b(replacement|parts?|spare)\b/.test(lead)) return true;
  return false;
}

// Words that name a model within a product line, and model codes (letters
// and digits together, four characters or more: RB2132, A2084, PH2083). A
// size is not a model: 40oz, 1.18L and 64GB never count.
const VARIANT_WORDS = new Set(["oled", "pro", "max", "mini", "plus", "ultra", "lite", "air", "go", "se", "xl"]);
const SIZE = /^\d+(\.\d+)?(oz|l|ml|cl|gb|tb|mm|cm|in|inch|w|v|mah|kg|g|lb|lbs|pcs?|pack|x|qt|quart)$/;

/** The models the first read names for a branded product, as words a listing must carry. */
export function modelWords(read: GuardRead): string[] {
  if (!squash(read.brand || "")) return [];
  const brand = new Set(words(read.brand || ""));
  const out = new Set<string>();
  for (const w of words(read.productName || "")) {
    if (brand.has(w)) continue;
    const code = /[a-z]/.test(w) && /\d/.test(w) && w.length >= 4 && !SIZE.test(w);
    if (VARIANT_WORDS.has(w) || code) out.add(w);
  }
  return [...out];
}

/** The model words of the read that a listing (title, seller, link) does not carry. */
export function missingModelWords(candidate: GuardCandidate, read: GuardRead): string[] {
  const text = squash(`${candidate.title || ""} ${candidate.source || ""} ${linkWords(candidate.link || "")}`);
  return modelWords(read).filter(w => !text.includes(w));
}

// What the gate writes when the page it was shown sells nothing.
const NOT_FOR_SALE = /\b(article|news|blog|review page|forum|encyclopedia|wiki|lecture|non-product|not a (product|listing|shop|store)|not (a )?product (listing|for sale)|not (offered )?for sale|sells nothing)\b/i;

/** Whether the gate's own reason says the page is not something for sale. */
export function reasonSaysNotForSale(why: string | undefined): boolean {
  return NOT_FOR_SALE.test(String(why || ""));
}

// A page of many products, and the path segments that name one product in it
// (Shopify's /collections/x/products/y is one product).
const COLLECTION_PATH = /\/(collections|category|categories|brand|brands)\/|productbrowse/i;
const PRODUCT_PATH = /\/(products?|p|dp|ip|itm|item|listing|pd)\//i;

/** Whether a listing's link is a collection, category or brand page rather than one product's page. */
export function isCollectionPage(link: string): boolean {
  try {
    const path = new URL(link).pathname;
    return COLLECTION_PATH.test(path) && !PRODUCT_PATH.test(path);
  } catch {
    return false;
  }
}

/** Whether a listing's link names one product's own page. */
export function isProductPage(link: string): boolean {
  try {
    return PRODUCT_PATH.test(new URL(link).pathname) && !isCollectionPage(link);
  } catch {
    return false;
  }
}

/** The tie as a known kind; anything missing or unrecognised is "none". */
export function readTie(raw: unknown): TieKind {
  const text = String(raw ?? "").trim().toLowerCase();
  return (TIE_KINDS as readonly string[]).includes(text) ? (text as TieKind) : "none";
}

/**
 * The answer the engine acts on, and the guard that changed it, if any.
 * Only "exact" and "likely" are ever changed, and only ever to "similar".
 */
export function guardMatch(
  answer: GuardAnswer,
  candidate: GuardCandidate,
  read: GuardRead
): { match: GateMatch; guard: GuardName | null } {
  const { match } = answer;
  if (match !== "exact" && match !== "likely") return { match, guard: null };
  if (reasonSaysNotForSale(answer.why)) return { match: "similar", guard: "not_for_sale" };
  if (isCollectionPage(candidate.link || "")) return { match: "similar", guard: "collection_page" };
  if (read.brand !== undefined) {
    const brand = String(read.brand).trim();
    if (squash(brand) && !carriesBrand(brand, candidate)) return { match: "similar", guard: "brand_veto" };
    if (!squash(brand) && match === "likely") return { match: "similar", guard: "no_brand_likely" };
    if (missingModelWords(candidate, read).length > 0) return { match: "similar", guard: "model_missing" };
  }
  if (isPartListing(candidate, read)) return { match: "similar", guard: "part_listing" };
  if (answer.tie !== undefined && readTie(answer.tie) === "none") return { match: "similar", guard: "no_tie" };
  return { match, guard: null };
}

// ── THE SECOND LOCK on a photo proven to be the same (same-photo.ts) ────────
// One picture is often used for two models, two sizes or a used one: Upright's
// "GO S" and "GO 2" share theirs. So the same photo counts as the same product
// only when what the two listings say agrees as well. Anything one states and
// the other does not is left to the gate: a refusal here costs one model call,
// never an answer.
const CONDITION = /\b(refurb\w*|renewed|reuse|reused|used|pre-?owned|open box|second hand|occasion|parts)\b/;
const PACK = /\b(\d{1,3})\s*-?\s*(?:packs?|pcs?|pieces?|count|ct|pairs?)\b|\b(?:set|pack|lot|box) of (\d{1,3})\b|\bx\s?(\d{1,2})\b/g;
const MEASURE = /\b(\d+(?:[.,]\d+)?)\s*-?\s*(oz|ounces?|ml|cl|l|liters?|litres?|qt|quarts?|gb|tb|kg|g|lbs?|inch(?:es)?|in|cm|mm|ft|mah)\b/g;
const GENERATION = /\b(?:go|pro|air|max|mini|plus|ultra|gen|generation|version|v|mk|mark|series|model|type|\p{L}{3,})\s+(\d(?:\.\d)?|[a-z]|ii|iii|iv)\b(?!\s*(?:pcs?|pieces?|packs?|count|pairs?|in|modes?|speeds?|colou?rs?|heads?|levels?|types?|settings?|way|x|-|%|\+))/gu;
const COLOURS = new Set("black white red blue navy teal green olive pink rose purple lilac lavender orange yellow gold silver grey gray brown beige cream".split(" "));
const EMPTY_WORDS = new Set("the and for with from new best buy shop amazon com ebay walmart target online sale official store free shipping men women kids home gift gifts product products".split(" "));

const all = (text: string, pattern: RegExp): string[] =>
  [...text.matchAll(pattern)].map(m => m.slice(1).filter(Boolean).join("").replace(",", ".")).filter(v => pattern !== PACK || v !== "1").sort();
const same = (a: string[], b: string[]): boolean => [...new Set(a)].sort().join("|") === [...new Set(b)].sort().join("|");

/** Whether two listings' names could be one product: nothing one says about model, size, pack, colour or condition is missing from or different in the other. */
export function namesAgree(one: string, other: string): boolean {
  const [a, b] = [one, other].map(t => fold(t).replace(/[\u2122\u00ae|:,()\[\]/]+/g, " ").replace(/\b(amazon|ebay|walmart)(\.com)?\b/g, " ").replace(/\s+/g, " ").trim());
  const [wa, wb] = [words(a), words(b)];
  if (CONDITION.test(a) !== CONDITION.test(b)) return false;
  if (!same(all(a, PACK), all(b, PACK)) || !same(all(a, GENERATION), all(b, GENERATION))) return false;
  const code = (w: string) => /[a-z]/.test(w) && /\d/.test(w) && w.length >= 4 && !SIZE.test(w) && !/^(ipx?\d+|\d+(in|st|nd|rd|th)\d*|\d+hz|\d+k)$/.test(w);
  const models = (list: string[]) => list.filter(w => VARIANT_WORDS.has(w) || code(w));
  if (!same(models(wa), models(wb))) return false;
  const sizes = [all(a, MEASURE), all(b, MEASURE)];
  if (sizes[0].length > 0 && sizes[1].length > 0 && !sizes[0].some(s => sizes[1].includes(s))) return false;
  const colours = [wa, wb].map(list => list.filter(w => COLOURS.has(w)));
  if (colours[0].length > 0 && colours[1].length > 0 && !colours[0].some(c => colours[1].includes(c))) return false;
  // And they must be talking about the same thing: a pan sold with a brush uses the brush's photo too.
  const stem = (w: string) => w.replace(/(ers?|ors?|ing|es|s)$/, "");
  const said = (list: string[]) => new Set(list.filter(w => w.length > 2 && !/^\d+$/.test(w) && !EMPTY_WORDS.has(w) && !COLOURS.has(w)).map(stem));
  const [sa, sb] = [said(wa), said(wb)];
  const shared = [...sa].filter(w => sb.has(w)).length;
  return shared >= 2 && shared / Math.min(sa.size, sb.size) >= 0.4;
}
