/**
 * A FAIR ALTERNATIVE.
 *
 * A smaller number is not a better deal. The same lamp for half the price is
 * no saving when it is used, sold out, six weeks away or badly reviewed, and a
 * shop that charges more for next-day delivery and easy returns is not busted
 * by one that offers neither. So before a listing is allowed to make a shop
 * look overpriced, the engine asks what buying it would really be like.
 *
 * Everything here is read from what the listing itself states: the search
 * provider's own fields, or the page's schema.org data. Nothing is inferred
 * and nothing is scored by a model. What is not stated stays unknown, and is
 * shown as unknown, because "we could not read it" and "it is bad" are
 * different things.
 *
 * What the engine does with it (scan.ts):
 *   - a used, refurbished or sold-out listing never supplies the price;
 *   - the page of the listing an answer rests on is opened first, to check;
 *   - a stated delivery fee is part of the price;
 *   - a badly reviewed listing is passed over for a sound one, and can never
 *     carry a verdict on its own;
 *   - a clearly worse deal lowers BUSTED to OVERPRICED (`clearlyWorse`).
 */
import { normalizeCurrency, parsePrice } from "./fx.ts";

export interface OfferFacts {
  /** The higher "full" price the page shows beside its own, in USD (listPriceOn). */
  listPrice?: number;
  /** False when the listing says used, refurbished, open box or for parts. */
  isNew?: boolean;
  inStock?: boolean;
  /** In the listing's own currency; the engine converts it with the price. 0 is free. */
  deliveryFee?: number;
  /** Business or calendar days, as stated, from order to door. */
  deliveryDays?: { min: number; max: number };
  /** Days to send it back. 0 when the listing says returns are not accepted. */
  returnDays?: number;
  /** Out of five. */
  rating?: number;
  reviews?: number;
}

type Row = Record<string, unknown>;

/** Below this, from at least this many buyers, a listing is not a fair alternative. */
export const POOR_RATING = 3.5;
export const POOR_RATING_MIN_REVIEWS = 20;

const USED = /\b(pre[- ]?owned|pre[- ]?loved|refurbished|renewed|open[- ]box|second[- ]?hand|for parts|not working)\b|^\s*used\b|[([-]\s*used\s*(?:[)\]-]|$)/i;
/** "Free over $35" says what a different basket would cost, not this one. */
const CONDITIONAL = /\b(over|above|orders?|spend|minimum|min\.|with|members?|prime|plus|pickup|in store)\b|\$?\d+\s*\+/i;

const num = (raw: unknown): number | undefined => {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : undefined;
  if (typeof raw !== "string") return undefined;
  const n = Number(raw.replace(/,/g, "").trim());
  return raw.trim() && Number.isFinite(n) ? n : undefined;
};

/** Whether a listing's own words say the item is not new. */
export function saysUsed(...texts: unknown[]): boolean {
  return texts.some((t) => typeof t === "string" && USED.test(t));
}

/** "Free delivery", "+$4.99 shipping", "Free 3-day delivery": what it says, or nothing. */
export function readDelivery(raw: unknown, currency: string): Pick<OfferFacts, "deliveryFee" | "deliveryDays"> {
  const said = Array.isArray(raw) ? raw.filter((t) => typeof t === "string").join("; ") : typeof raw === "string" ? raw : "";
  // "Free delivery & 30-day returns": the second half is not about delivery.
  const text = said.split(/[;\u00b7&|\n]|[.,](?!\d)|\band\b/i).filter((part) => !/\b(returns?|refunds?)\b/i.test(part)).join(" ").trim();
  if (!text) return {};
  const out: Pick<OfferFacts, "deliveryFee" | "deliveryDays"> = {};
  const days = /\b(\d{1,2})\s*(?:-|to|\u2013)\s*(\d{1,2})\s*(?:business\s+|working\s+)?days?\b/i.exec(text) ?? /\b(\d{1,2})[- ](?:business[- ]|working[- ])?days?\b/i.exec(text);
  if (days) {
    const min = Number(days[1]), max = Number(days[2] ?? days[1]);
    if (max >= min && max > 0) out.deliveryDays = { min, max };
  }
  // A fee is only taken when the text states one figure and no condition.
  if (CONDITIONAL.test(text)) return out;
  if (/\bfree\b/i.test(text)) { out.deliveryFee = 0; return out; }
  const amounts = text.match(/[$\u00a3\u20ac]\s?\d+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?\s?[$\u00a3\u20ac]/g) ?? [];
  if (amounts.length === 1) {
    const fee = parsePrice(amounts[0], currency);
    if (fee.amount !== null && fee.currency === (currency || "USD")) out.deliveryFee = fee.amount;
  }
  return out;
}

function ratingOf(value: unknown, count: unknown, best: unknown = 5): Pick<OfferFacts, "rating" | "reviews"> {
  const rating = num(value), reviews = num(count), top = num(best) || 5;
  if (rating === undefined || rating <= 0 || rating > top) return {};
  return { rating: Math.round((rating / top) * 50) / 10, ...(reviews !== undefined && reviews > 0 ? { reviews: Math.round(reviews) } : {}) };
}

/**
 * What a search provider's row says about buying it. Field names cover Serper
 * and SerpApi. Their star rating is left out on purpose: it is the product's,
 * gathered over every shop that sells it, so it says nothing about this one.
 */
export function factsFromRow(row: Row, currency = "USD"): OfferFacts {
  const facts: OfferFacts = {
    ...readDelivery(row.delivery ?? row.shipping, currency || "USD"),
  };
  if (saysUsed(row.second_hand_condition, row.condition, row.title)) facts.isNew = false;
  if (row.in_stock === false || row.out_of_stock === true) facts.inStock = false;
  return facts;
}

/** Whether this listing can supply a price at all: new, and there to be bought. */
export const sellable = (facts: OfferFacts | undefined): boolean => facts?.isNew !== false && facts?.inStock !== false;

export const poorlyReviewed = (facts: OfferFacts | undefined): boolean =>
  facts?.rating !== undefined && facts.rating < POOR_RATING && (facts.reviews ?? 0) >= POOR_RATING_MIN_REVIEWS;

// ── The page's own schema.org data ──────────────────────────────

const list = (v: unknown): Row[] => (Array.isArray(v) ? v : v ? [v] : []).filter((x): x is Row => !!x && typeof x === "object");
const word = (v: unknown): string => String(v ?? "").split("/").pop()!.toLowerCase();

function productNodes(html: string): Row[] {
  const out: Row[] = [];
  for (const block of html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi) || []) {
    const inner = block.replace(/^<script[^>]*>/i, "").replace(/<\/script>$/i, "");
    let parsed: unknown;
    try { parsed = JSON.parse(inner.trim()); } catch { continue; }
    for (const top of list(parsed)) {
      for (const node of [top, ...list(top["@graph"])]) {
        if (list([node]).length && [node["@type"]].flat().some((t) => t === "Product" || t === "ProductGroup")) out.push(node);
      }
    }
  }
  return out;
}

/** Days in a schema.org QuantitativeValue. Hours are rounded up; other units are not guessed. */
function daysIn(raw: unknown): { min: number; max: number } | undefined {
  const q = list(raw)[0];
  if (!q) return undefined;
  const unit = String(q.unitCode ?? q.unitText ?? "DAY").toUpperCase();
  const per = /^(D|DAY|DAYS)$/.test(unit) ? 1 : /^(HUR|HOUR|HOURS)$/.test(unit) ? 1 / 24 : /^(WEE|WEEK|WEEKS)$/.test(unit) ? 7 : 0;
  const min = num(q.minValue ?? q.value), max = num(q.maxValue ?? q.value);
  if (!per || min === undefined || max === undefined || max < min || min < 0) return undefined;
  return { min: Math.ceil(min * per), max: Math.ceil(max * per) };
}

/** The delivery terms for one country, or the only ones given when they name none. */
function shippingFor(details: Row[], country: string): Row | undefined {
  const places = (d: Row) => list(d.shippingDestination).flatMap((p) => [p.addressCountry].flat()).map((c) => String((c as Row)?.name ?? c ?? "").toUpperCase()).filter(Boolean);
  return details.find((d) => places(d).includes(country.toUpperCase())) ?? details.find((d) => places(d).length === 0);
}

export interface PageOffer {
  facts: OfferFacts;
  /** Every price the page states for this product, in `currency`. */
  prices: number[];
  currency: string;
}

/** What a product page says about buying the product, from its structured data only. */
export function offerFromPage(html: string, country = "us"): PageOffer {
  const facts: OfferFacts = {};
  const prices: number[] = [];
  let currency = "";
  const node = productNodes(html)[0];
  if (!node) return { facts, prices, currency };

  const direct = [...list(node.offers), ...list(node.hasVariant).flatMap((v) => list(v.offers))];
  const offers = direct.flatMap((o) => [o, ...list(o.offers)]);
  for (const offer of offers) {
    const spec = list(offer.priceSpecification)[0];
    const stated = normalizeCurrency(String(offer.priceCurrency ?? spec?.priceCurrency ?? ""));
    currency ||= stated;
    for (const raw of [offer.price ?? spec?.price, offer.lowPrice, offer.highPrice]) {
      const amount = raw === undefined || raw === null ? null : parsePrice(raw, stated).amount;
      if (amount && amount > 0 && stated === currency) prices.push(amount);
    }
  }

  const states = offers.map((o) => word(o.availability)).filter(Boolean);
  if (states.length > 0) facts.inStock = states.some((s) => !/^(outofstock|soldout|discontinued)$/.test(s));
  const conditions = offers.map((o) => word(o.itemCondition)).concat(word(node.itemCondition)).filter(Boolean);
  if (conditions.length > 0) facts.isNew = conditions.some((c) => c === "newcondition" || c === "new");

  const shipping = shippingFor(offers.flatMap((o) => list(o.shippingDetails)), country);
  if (shipping) {
    const rate = list(shipping.shippingRate)[0];
    const fee = num(rate?.value ?? rate?.maxValue);
    if (fee !== undefined && fee >= 0 && (!rate?.currency || !currency || normalizeCurrency(String(rate.currency)) === currency)) facts.deliveryFee = fee;
    const time = list(shipping.deliveryTime)[0];
    const handling = daysIn(time?.handlingTime), transit = daysIn(time?.transitTime);
    if (transit) facts.deliveryDays = { min: transit.min + (handling?.min ?? 0), max: transit.max + (handling?.max ?? 0) };
  }

  const policy = offers.flatMap((o) => list(o.hasMerchantReturnPolicy)).concat(list(node.hasMerchantReturnPolicy))[0];
  if (policy) {
    const kind = word(policy.returnPolicyCategory);
    const days = num(policy.merchantReturnDays);
    if (kind === "merchantreturnnotpermitted") facts.returnDays = 0;
    else if (days !== undefined && days > 0) facts.returnDays = Math.round(days);
  }

  const score = list(node.aggregateRating)[0];
  if (score) Object.assign(facts, ratingOf(score.ratingValue, score.reviewCount ?? score.ratingCount, score.bestRating));
  return { facts, prices, currency };
}

/**
 * The crossed-out price beside the real one, or null.
 *
 * Read only where the page itself ties it to the price being asked: Shopify's
 * product data, schema.org's list price, WooCommerce's del and ins. A page is
 * full of other products with crossed-out prices, so one that stands alone is
 * not read. The two raw figures are compared with each other, so it does not
 * matter whether the page counts in cents.
 */
export function listPriceOn(html: string, asking: number): number | null {
  if (!(asking > 0)) return null;
  const isAsking = (n: number) => Math.abs(n - asking) < 0.005 || Math.abs(n / 100 - asking) < 0.005;
  const believable = (was: number, now: number) => (now > 0 && isAsking(now) && was > now * 1.02 && was < now * 20 ? Math.round((was / now) * asking * 100) / 100 : null);
  const raw = (v: string | undefined) => Number(String(v ?? "").replace(/"/g, ""));
  for (const [chunk] of html.matchAll(/"price"\s*:\s*"?\d+(?:\.\d+)?"?[^{}]{0,600}?"compare_at_price"\s*:\s*"?\d+(?:\.\d+)?"?/g)) {
    const found = believable(raw(/"compare_at_price"\s*:\s*("?[\d.]+"?)$/.exec(chunk)?.[1]), raw(/^"price"\s*:\s*("?[\d.]+"?)/.exec(chunk)?.[1]));
    if (found) return found;
  }
  for (const offer of productNodes(html).slice(0, 1).flatMap((n) => list(n.offers))) {
    const now = num(offer.price);
    for (const spec of list(offer.priceSpecification)) {
      if (!/ListPrice|StrikethroughPrice|MSRP|SRP/i.test(String(spec.priceType ?? ""))) continue;
      const found = believable(num(spec.price) ?? 0, now ?? asking);
      if (found) return found;
    }
  }
  for (const [, was, now] of html.matchAll(/<del\b[^>]*>([\s\S]{0,400}?)<\/del>[\s\S]{0,200}?<ins\b[^>]*>([\s\S]{0,400}?)<\/ins>/gi)) {
    const text = (h: string) => parsePrice(h.replace(/<[^>]+>/g, "").replace(/&nbsp;|&#160;/g, " ").replace(/&#36;/g, "$").replace(/&euro;|&#8364;/g, "\u20ac").replace(/&pound;|&#163;/g, "\u00a3").trim()).amount ?? 0;
    const found = believable(text(was), text(now));
    if (found) return found;
  }
  return null;
}

/**
 * Their "full" price, when it is one nobody we matched asks. Said only as
 * that: we measured other shops today, not what this shop charged last month.
 */
export function untrueListPrice(asking: OfferFacts | undefined, price: number, elsewhere: readonly number[]): number | undefined {
  const was = asking?.listPrice;
  return was && was > price * 1.05 && elsewhere.length > 0 && elsewhere.every((p) => p < was * 0.95) ? was : undefined;
}

// ── What the two offers come to, side by side ───────────────────

/** Slower by more than this, on both shops' own figures, is a different service. */
const MUCH_SLOWER_DAYS = 10;

/**
 * Why the cheaper listing is clearly a worse deal, or null. Only facts both
 * shops state are compared, so silence is never held against either.
 */
export function clearlyWorse(asking: OfferFacts | undefined, found: OfferFacts | undefined): string | null {
  if (!asking || !found) return null;
  if (asking.deliveryDays && found.deliveryDays && found.deliveryDays.min - asking.deliveryDays.max > MUCH_SLOWER_DAYS) {
    return `Cheaper, but slower: ${daysText(found.deliveryDays)} to arrive there, ${daysText(asking.deliveryDays)} here.`;
  }
  if (found.returnDays === 0 && (asking.returnDays ?? 0) >= 14) {
    return `Cheaper, but no returns there. This shop takes it back for ${asking.returnDays} days.`;
  }
  return null;
}

export const daysText = (d: { min: number; max: number }): string => (d.min === d.max ? `${d.max} ${d.max === 1 ? "day" : "days"}` : `${d.min} to ${d.max} days`);

export interface OfferRow {
  what: "Delivery" | "Returns" | "Reviews";
  asking: string;
  found: string;
  /** Which side is better on this row, when both state it. */
  better: "asking" | "found" | "same" | "mixed" | null;
}

export const UNSTATED = "Not stated";
const pickBetter = (asking: number | undefined, found: number | undefined, more: boolean): OfferRow["better"] =>
  asking === undefined || found === undefined ? null : asking === found ? "same" : (asking > found) === more ? "asking" : "found";

/** Faster and cheaper to ship can point different ways, and then neither shop has the better delivery. */
function betterDelivery(asking: OfferFacts | undefined, found: OfferFacts | undefined): OfferRow["better"] {
  const sides = [pickBetter(asking?.deliveryDays?.max, found?.deliveryDays?.max, false), pickBetter(asking?.deliveryFee, found?.deliveryFee, false)].filter((s) => s !== null);
  const ahead = [...new Set(sides.filter((s) => s !== "same"))];
  return sides.length === 0 ? null : ahead.length === 0 ? "same" : ahead.length === 1 ? ahead[0] : "mixed";
}

/** The found price is a landed one, so its fee is already in it; the asking price is the shop's own tag, so its fee comes on top. */
function deliveryText(f: OfferFacts | undefined, feeIs: "included" | "extra"): string {
  const fee = f?.deliveryFee === undefined ? "" : f.deliveryFee === 0 ? "Free" : `$${f.deliveryFee.toFixed(2)} ${feeIs}`;
  const time = f?.deliveryDays ? daysText(f.deliveryDays) : "";
  return [fee, time].filter(Boolean).join(", ") || UNSTATED;
}

/** The rows of "what the difference buys". Rows neither shop states are left out. */
export function compareOffers(asking: OfferFacts | undefined, found: OfferFacts | undefined): OfferRow[] {
  const returns = (f: OfferFacts | undefined) => (f?.returnDays === undefined ? UNSTATED : f.returnDays === 0 ? "None" : `${f.returnDays} days`);
  const reviews = (f: OfferFacts | undefined) => (f?.rating === undefined ? UNSTATED : `${f.rating.toFixed(1)} of 5${f.reviews ? ` (${f.reviews.toLocaleString("en-US")})` : ""}`);
  const rows: OfferRow[] = [
    {
      what: "Delivery", asking: deliveryText(asking, "extra"), found: deliveryText(found, "included"),
      better: betterDelivery(asking, found),
    },
    { what: "Returns", asking: returns(asking), found: returns(found), better: pickBetter(asking?.returnDays, found?.returnDays, true) },
    { what: "Reviews", asking: reviews(asking), found: reviews(found), better: pickBetter(asking?.rating, found?.rating, true) },
  ];
  return rows.filter((r) => r.asking !== UNSTATED || r.found !== UNSTATED);
}

const GAIN: Record<OfferRow["what"], string> = { Delivery: "better delivery", Returns: "longer returns", Reviews: "better reviews" };
const join = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`);

/** The one sentence over the table: what paying more gets, on what the shops themselves state. */
export function whatItBuys(rows: OfferRow[]): string {
  const dearer = rows.filter((r) => r.better === "asking").map((r) => GAIN[r.what]);
  const cheaper = rows.filter((r) => r.better === "found").map((r) => GAIN[r.what]);
  if (dearer.length && cheaper.length) return `It buys ${join(dearer)}. The cheaper shop has ${join(cheaper)}.`;
  if (dearer.length) return `It buys ${join(dearer)}. You decide if that is worth it.`;
  if (cheaper.length) return `Nothing they state. The cheaper shop also has ${join(cheaper)}.`;
  if (rows.some((r) => r.better === "mixed")) return "One shop is faster, the other cheaper to ship.";
  if (rows.length && rows.every((r) => r.better === "same")) return "Nothing we can see. Both shops promise the same.";
  if (rows.some((r) => r.better === "same")) return "Nothing, where both of them say. Ask about the rest before you pay.";
  if (!rows.length) return "Neither shop says. Check delivery and returns before you pay.";
  return rows.some((r) => r.asking !== UNSTATED) && rows.some((r) => r.found !== UNSTATED)
    ? "They do not say enough to compare. Ask before you pay." : "Only one of them says. Ask the other before you pay.";
}
