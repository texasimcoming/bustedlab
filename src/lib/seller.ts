/**
 * WHO IS SELLING THIS, AND WHAT THAT RULES OUT.
 *
 * Two mistakes the production evaluation caught (run 13), both about the
 * seller in the photo rather than the product:
 *
 *   THE SELLER IS NOT THE SOURCE. Google Lens finds the seller's own page
 *   first, because it is the same picture. The gate rightly calls it
 *   "exact", and the engine then answered "cheapest: $99.99" with the very
 *   page the photo was taken of, and stopped looking. Three of the six
 *   scans ended that way. A listing on the seller's own store proves what
 *   the product is; it is never the cheaper source of it.
 *
 *   A STORE'S LABEL IS NOT A BRAND. A store that puts its own name on a
 *   factory product states that name as the product's brand, and the brand
 *   veto (match-guards.ts) then refuses every other seller of the same item
 *   for not carrying it. The name is treated as a label only when it is the
 *   store's own name AND not one independent listing in a wide enough
 *   answer carries it. A real brand sold from its own store (Stanley,
 *   Govee) is resold under its name everywhere, so its veto stands.
 *
 * Marketplaces are never "the seller": another shop on the same marketplace
 * is as good a source as any.
 *
 * Zero imports, like match-guards.ts, so the offline checks run this file.
 */
export interface Seller {
  /** The store's registrable domain, "sharperimage.com"; "" when the picture shows a name and no address. */
  domain: string;
  /** What the store is called, reduced to its core (storeCore): from its address, and from the name in the picture. */
  names: string[];
  /** The page itself, when the scan was of a link. */
  page?: string;
}

export interface SoldBy {
  title: string;
  source?: string;
  productUrl: string;
}

// Sites where many independent sellers list side by side, plus the apps whose
// name shows up in a screenshot's address bar without being a store.
const NOT_ONE_SELLER = new Set([
  "amazon", "ebay", "walmart", "etsy", "aliexpress", "alibaba", "temu", "shein", "wish", "dhgate", "banggood", "1688",
  "tiktok", "instagram", "facebook", "pinterest", "youtube", "google", "snapchat", "threads", "twitter", "x", "whatsapp",
  "shop", "shopify", "myshopify", "linktr", "lnk", "bit", "mercari", "poshmark", "vinted", "depop", "wayfair", "target",
  "bol", "allegro", "cdiscount", "zalando", "otto", "rakuten", "mercadolibre", "flipkart", "newegg", "onbuy", "fruugo",
]);

const SECOND_LEVEL = new Set(["co", "com", "net", "org", "gov", "ac", "ltd"]);

/** "https://www.shop.brand.co.uk/x" -> "brand.co.uk"; "" when it is not a host. */
export function registrableDomain(value: string): string {
  let host = String(value || "").trim().toLowerCase();
  try {
    host = new URL(/^[a-z]+:\/\//.test(host) ? host : `https://${host}`).hostname;
  } catch {
    return "";
  }
  const parts = host.split(".").filter(Boolean);
  if (parts.length < 2 || !/^[a-z]{2,}$/.test(parts[parts.length - 1])) return "";
  // A store on Shopify's own domain is its own site: "shop.myshopify.com".
  if (/\.myshopify\.com$/.test(host)) return parts.slice(-3).join(".");
  const take = parts.length >= 3 && parts[parts.length - 1].length === 2 && SECOND_LEVEL.has(parts[parts.length - 2]) ? 3 : 2;
  return parts.slice(-take).join(".");
}

const nameOf = (domain: string): string => domain.split(".")[0] || "";
const squash = (text: string): string => String(text || "").toLowerCase().replace(/[^a-z0-9]/g, "");

// Words a store wears around its name. "getflowlife.com", "Flowlife US" and
// "FlowLife Official Store" are one shop.
const STORE_WORDS = new Set([
  "official", "store", "shop", "shopping", "marketplace", "online", "the", "get", "try", "buy", "my", "hq", "inc", "llc", "ltd", "gmbh", "co",
  "us", "usa", "uk", "eu", "ca", "au", "nl", "de", "fr", "es", "it", "be", "ie",
]);

/**
 * A store's name with everything around it taken off, so two ways of writing
 * one store compare equal. Deliberately generous: taking a stranger for the
 * seller costs a verdict, and taking the seller for a stranger accuses a
 * shop with its own price.
 */
export function storeCore(name: string): string {
  const text = String(name || "").trim().replace(/^@/, "");
  const domain = /\s/.test(text) ? "" : registrableDomain(text);
  const words = (domain ? nameOf(domain) : text).toLowerCase().replace(/['\u2019]/g, "").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const kept = words.filter(w => !STORE_WORDS.has(w));
  let core = (kept.length ? kept : words).join("");
  // The same words run together, as an address or a handle writes them.
  for (const edge of [/^(?:official|shop|get|try|buy|the|my)/, /(?:official|store|shop|online|usa|us|uk|eu|hq)$/]) {
    const bare = core.replace(edge, "");
    if (bare.length >= 4) core = bare;
  }
  return core;
}

/**
 * The store a photo or a link is from, or null when there is none to name.
 * An ad often shows a shop's name and no address, so the name counts too.
 * A marketplace or a social app is never the seller, by either.
 */
export function sellerFrom(address: string | null | undefined, page?: string, storeName?: string): Seller | null {
  const found = registrableDomain(address || "");
  const domain = found && (/\.myshopify\.com$/.test(found) || !NOT_ONE_SELLER.has(nameOf(found))) ? found : "";
  const names = [...new Set([domain, storeName || ""].map(storeCore))].filter(n => n.length >= 2 && !NOT_ONE_SELLER.has(n));
  if (!domain && names.length === 0) return null;
  return { domain, names, ...(page ? { page } : {}) };
}

const onGoogle = (domain: string): boolean => /^google\./.test(domain);

/** Whether a listing is on the seller's own store. */
export function isSellersOwn(listing: SoldBy, seller: Seller | null | undefined): boolean {
  if (!seller) return false;
  const domain = registrableDomain(listing.productUrl);
  const site = domain && !onGoogle(domain) ? domain : "";
  if (site && site === seller.domain) return true;
  // The same store under another ending ("nuvira.nl" and "nuvira.com"), on
  // Shopify's own domain, or named in words: a Google Shopping row links to
  // Google and says "Sharper Image", "sharperimage.com" or "eBay - nuvira".
  const written = [site, ...String(listing.source || "").split(/\s+[-\u2013|]\s+/)].map(storeCore);
  return written.some(name => name !== "" && seller.names.includes(name));
}

/** Independent listings needed before a name's absence from them says anything. */
export const LABEL_MIN_LISTINGS = 10;
/** Different sellers that must have the same item, unlabelled, before the label is set aside in an answer. */
export const LABEL_MIN_SELLERS = 2;

/**
 * Whether `brand` is only the store's own label on this product: the store's
 * name, carried by not one independent listing in a wide enough answer.
 */
export function isStoreLabel(
  brand: string | undefined, seller: Seller | null, listings: SoldBy[],
  carriesBrand: (brand: string, listing: { title: string; source?: string; link?: string }) => boolean
): boolean {
  const wanted = squash(brand || "");
  if (!seller?.domain || wanted.length < 3) return false;
  const store = squash(nameOf(seller.domain));
  if (!(store === wanted || (wanted.length >= 4 && store.includes(wanted)) || (store.length >= 4 && wanted.includes(store)))) return false;
  const independent = listings.filter(l => !isSellersOwn(l, seller));
  if (independent.length < LABEL_MIN_LISTINGS) return false;
  return !independent.some(l => carriesBrand(brand!, { title: l.title, source: l.source, link: l.productUrl }));
}

/**
 * The seller of a listing as one word to count by, or "" when it has none.
 * One shop is one seller however it turns up: "aliexpress.com" and
 * "aliexpress.us", or a shop's own page and its Google Shopping row.
 */
export function sellerKey(listing: SoldBy): string {
  const domain = registrableDomain(listing.productUrl);
  return storeCore(domain && !onGoogle(domain) ? domain : String(listing.source || "").split(/\s+[-\u2013|]\s+/)[0]);
}

// ── The market a price belongs to ──
// A euro or sterling asking price can only be judged against a price in the
// same currency (SAME-MARKET VERDICTS), and the US index has almost none.
// Only currencies whose sign cannot be mistaken for another's are here: a
// Canadian or Australian listing writes "$" too, and a misread market is a
// wrong verdict.
const EURO_MARKETS = new Set(["nl", "de", "fr", "es", "it", "be", "at", "ie", "pt", "fi"]);

/** The Google country to search for a price in the asking currency; "us" when that is the right one or unknown. */
export function marketFor(currency: string | null | undefined, address?: string | null): string {
  const code = String(currency || "").toUpperCase();
  if (code === "GBP") return "gb";
  if (code !== "EUR") return "us";
  const tld = registrableDomain(address || "").split(".").pop() || "";
  return EURO_MARKETS.has(tld) ? tld : "de";
}
