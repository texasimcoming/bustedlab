/**
 * AFFILIATE LINKS, OFF BY DEFAULT.
 *
 * Rewrites one link and nothing else: the outbound link to the cheaper
 * listing, on a verdict, on a closest match and on a shared scan's page. An
 * eBay listing goes through eBay's own programme when EBAY_CAMPAIGN_ID is set
 * (no network in between taking a share); every other shop goes through the
 * network in AFFILIATE_PROVIDER when AFFILIATE_KEY has that network's shape.
 * Anything else, including a missing or malformed key, a link that is not a
 * direct merchant page, or a link already wrapped, goes out as the direct
 * URL, which is always the fallback.
 *
 * A commission is only ever claimed on a link a person tapped themselves, and
 * the page says so beside the button. Nothing here opens, preloads or drops a
 * cookie for a shop nobody chose to visit.
 *
 * Commission can never influence which listing is shown: this runs in the
 * scan route on a result the engine has already finished deciding, the
 * engine (src/lib/scan.ts) does not import this file, and this file imports
 * nothing. The cached result, the ledger and every other link keep the
 * direct URL. scripts/check-affiliate.mjs holds all of that in place.
 *
 * Link formats, from each network's documentation (checked 2026-10-04):
 *   Sovrn Commerce (formerly VigLink), manual link wrapping:
 *     redirect.viglink.com?key=<API key>&u=<URL-encoded destination>
 *     (only the destination is encoded, never the whole link; the API key
 *     is on the site's row in the Commerce Settings page)
 *   Skimlinks Link Wrapper:
 *     https://go.skimresources.com/?id=<publisher id>X<domain id>&url=<URL-encoded destination>
 *     (the id is the domain-specific id from the Publisher Hub; the optional
 *     sref names the page the link sits on)
 *   eBay Partner Network, parameters added to the listing's own address:
 *     mkevt=1 (a click), mkcid=1 (the partner network), mkrid=<the site's
 *     rotation id>, campid=<10-digit campaign id>, toolid=10001
 *     (developer.ebay.com, ref-epn-link; checked 2026-12-26 for the three
 *     sites below. A site not listed goes out direct.)
 */
export type AffiliateProvider = "sovrn" | "skimlinks";

const KEY_SHAPE: Record<AffiliateProvider, RegExp> = {
  // Sovrn's API keys are alphanumeric strings (32 hex characters in practice).
  sovrn: /^[A-Za-z0-9]{16,64}$/,
  // "<publisher id>X<domain id>", e.g. 123456X1234567.
  skimlinks: /^\d{3,10}X\d{3,12}$/,
};

/** eBay's rotation id per site: a wrong one credits nobody, so only confirmed ones are here. */
const EBAY_ROTATION: Record<string, string> = {
  "ebay.com": "711-53200-19255-0",
  "ebay.co.uk": "710-53481-19255-0",
  "ebay.de": "707-53477-19255-0",
};

/** Hosts whose links are never wrapped: our own pages, search pages, and the networks' own redirects. */
const NEVER_WRAP = /(^|\.)(bustedlab\.com|google\.[a-z.]+|redirect\.viglink\.com|go\.skimresources\.com|go\.redirectingat\.com)$/i;

export interface AffiliateConfig {
  provider: AffiliateProvider;
  key: string;
}

/** The configured network, or null when wrapping is off (the default) or the key is malformed. */
export function affiliateConfig(env: Record<string, string | undefined> = process.env): AffiliateConfig | null {
  const provider = String(env.AFFILIATE_PROVIDER || "").trim().toLowerCase();
  const key = String(env.AFFILIATE_KEY || "").trim();
  if (provider !== "sovrn" && provider !== "skimlinks") return null;
  return KEY_SHAPE[provider].test(key) ? { provider, key } : null;
}

/** The eBay Partner Network campaign, or null when it is off (the default) or malformed. */
export function ebayCampaign(env: Record<string, string | undefined> = process.env): string | null {
  const id = String(env.EBAY_CAMPAIGN_ID || "").trim();
  return /^\d{10}$/.test(id) ? id : null;
}

/** The eBay listing's own address with our campaign on it, or null when it is not one we can credit. */
export function ebayPartnerLink(url: string, campaign: string | null): string | null {
  if (!campaign) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const rotation = EBAY_ROTATION[parsed.hostname.toLowerCase().replace(/^(www|m)\./, "")];
  // Someone else's campaign already on it: theirs, and never overwritten.
  if (parsed.protocol !== "https:" || !rotation || parsed.searchParams.has("campid")) return null;
  for (const [key, value] of [["mkevt", "1"], ["mkcid", "1"], ["mkrid", rotation], ["campid", campaign], ["toolid", "10001"]]) {
    parsed.searchParams.set(key, value);
  }
  return parsed.toString();
}

/**
 * How the privacy page names each programme: who it is, the host a link
 * passes through on the way (eBay's goes straight to eBay), and its own
 * privacy policy (checked 2026-10-04; eBay's 2026-12-26).
 */
export interface AffiliateNetwork { name: string; redirectHost?: string; policy: string }
export const AFFILIATE_NETWORKS: Record<AffiliateProvider | "ebay", AffiliateNetwork> = {
  sovrn: { name: "Sovrn Commerce", redirectHost: "redirect.viglink.com", policy: "sovrn.com/privacy-policy/privacy-policy" },
  skimlinks: { name: "Skimlinks", redirectHost: "go.skimresources.com", policy: "skimlinks.com/privacy-policy" },
  ebay: { name: "eBay Partner Network", policy: "ebay.com/privacy" },
};

/**
 * The programmes links go through right now: none when they go out direct
 * (the default, and also when a key is malformed). The privacy page names
 * them from this, so the page says what the scan route does.
 */
export function activeAffiliateNetworks(env: Record<string, string | undefined> = process.env): AffiliateNetwork[] {
  const config = affiliateConfig(env);
  return [
    ...(ebayCampaign(env) ? [AFFILIATE_NETWORKS.ebay] : []),
    ...(config ? [AFFILIATE_NETWORKS[config.provider]] : []),
  ];
}

/** The wrapped link for a direct merchant URL, or the URL itself. */
export function wrapOutboundLink(url: string, config: AffiliateConfig | null, sourcePage = "https://www.bustedlab.com/"): string {
  if (!config || !url) return url;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if ((parsed.protocol !== "https:" && parsed.protocol !== "http:") || NEVER_WRAP.test(parsed.hostname)) return url;
  const destination = encodeURIComponent(url);
  return config.provider === "sovrn"
    ? `https://redirect.viglink.com?key=${encodeURIComponent(config.key)}&u=${destination}`
    : `https://go.skimresources.com/?id=${config.key}&url=${destination}&sref=${encodeURIComponent(sourcePage)}`;
}

/** Where a tap on the cheaper listing goes, and whether it can earn a commission. */
export function outboundLink(url: string, env: Record<string, string | undefined> = process.env): { href: string; paid: boolean } {
  const href = ebayPartnerLink(url, ebayCampaign(env)) ?? wrapOutboundLink(url, affiliateConfig(env));
  return { href, paid: href !== url };
}

/**
 * The one place a result's outbound link is wrapped, when it goes straight to
 * a merchant. The verdict is already decided, cached and recorded by then, and
 * everything else on the result is returned untouched. linkPays tells the page
 * to say so beside the button.
 */
export function withAffiliateLink<T extends { mode: string; sourceProduct: { affiliateUrl: string; linkIsDirect?: boolean } }>(
  result: T,
  env: Record<string, string | undefined> = process.env
): T {
  if ((result.mode !== "FINDER" && result.mode !== "VERDICT") || result.sourceProduct.linkIsDirect === false) return result;
  const { href, paid } = outboundLink(result.sourceProduct.affiliateUrl, env);
  if (!paid) return result;
  return { ...result, sourceProduct: { ...result.sourceProduct, affiliateUrl: href, linkPays: true } };
}
