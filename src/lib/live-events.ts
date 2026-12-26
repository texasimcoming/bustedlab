/**
 * WHAT THE SCAN SCREEN SHOWS WHILE A SCAN RUNS.
 *
 * The engine already records each decision it makes (traceStep in
 * scan-trace.ts). This turns those steps into the few facts a shopper can
 * follow: what the photo was read as, how many listings the search brought
 * back, which pictures are being compared with it, and why each was ruled
 * out. Every number and picture on the scan screen comes from here, so the
 * screen can only show work that is really happening.
 *
 * What leaves the server is chosen field by field. Prompts, model names,
 * costs, search queries and the gate's own free-text reasons stay behind:
 * a reason is one of the fixed phrases below, so a model's wording about a
 * named shop is never put in front of a visitor. Pictures go through the
 * signed image proxy like every other listing photo.
 *
 * Zero imports, so the offline checks run this file; the signer is passed in.
 */
interface Step { step: string; [key: string]: unknown }
/** Turns a listing's picture address into a signed proxy path (proxyImagePath in image-proxy.ts). */
type Sign = (url: string) => string;

export interface LiveItem {
  id: string;
  /** Signed proxy path, or "" when the listing came without a picture. */
  img: string;
  site: string;
}

/** "skip" is a listing nobody could judge: its picture did not load, or no model answered. It is never counted as ruled out. */
export type LiveVerdict = "same" | "close" | "no" | "skip";

/** The reason the engine records on a listing that was not judged (scan.ts). */
export const UNJUDGED = "verification unavailable";

export type LiveEvent =
  | { t: "read"; what: string; brand: string; price: number | null; currency: string }
  | { t: "page"; what: string; img: string; price: number | null; currency: string }
  | { t: "found"; listings: number; sites: number; items: LiveItem[] }
  | { t: "compare"; items: LiveItem[] }
  | { t: "judged"; items: { id: string; verdict: LiveVerdict; why: string }[] }
  | { t: "deeper" }
  | { t: "pricing" }
  | { t: "locked"; confidence: "exact" | "likely" };

/** How the answer was reached, kept with the result. */
export interface ScanEvidence {
  /** Listings the image searches returned, and the number of sites they are on. */
  listings: number;
  sites: number;
  /** Pictures compared with the photo one by one, and how many of them were not it. */
  compared: number;
  ruledOut: number;
  /** What ties the matched listing to the photo, in words. Empty when nothing did. */
  tie: string;
  seconds: number;
  /** A few of the listings that were ruled out, and why. */
  rejected: (LiveItem & { why: string })[];
  /** Other shops proven to use the scanned photo itself, cheapest first, with their prices in dollars. A shop another person scanned has no name here. */
  samePhoto?: { site: string; price: number }[];
}

interface Traced { title?: string; source?: string; link?: string; image?: string; match?: string; tie?: string | null; guard?: string; why?: string; price?: number; own?: boolean }

const MAX_SHOWN = 12;

/** Stable within a scan: the same listing keeps its place on the screen from "found" to "judged". */
function idOf(c: Traced): string {
  const key = c.link || c.image || c.title || "";
  let h = 5381;
  for (let i = 0; i < key.length; i++) h = ((h * 33) ^ key.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/** The site a listing is on. A Google Shopping link is on Google's host, so the seller's name is used there. */
export function siteOf(c: Traced): string {
  try {
    const host = new URL(c.link || "").hostname.toLowerCase().replace(/^www\./, "");
    if (!/(^|\.)google\./.test(host)) return host.slice(0, 40);
  } catch {
    /* no link: the seller's name is all there is */
  }
  return String(c.source || "").replace(/\s+/g, " ").trim().slice(0, 40);
}

function itemOf(c: Traced, sign: Sign): LiveItem {
  const image = String(c.image || "");
  // traceCandidate cuts a very long address short, and half an address is no picture.
  const usable = /^https?:\/\//.test(image) && image.length < TRACE_IMAGE_MAX;
  return { id: idOf(c), img: usable ? sign(image) : "", site: siteOf(c) };
}
export const TRACE_IMAGE_MAX = 500;

const TIE_WORDS: Record<string, string> = {
  logo: "Same logo",
  text: "Same printed text",
  part: "Same distinctive part",
  photo: "Same product photo",
};
const GUARD_WORDS: Record<string, string> = {
  brand_veto: "Different brand",
  model_missing: "Different model",
  part_listing: "Only a part of it",
  not_for_sale: "Not for sale",
  collection_page: "Not one product",
  no_tie: "Looks alike, unproven",
  no_brand_likely: "Looks alike, unproven",
};

function judgementOf(c: Traced): { verdict: LiveVerdict; why: string } {
  if (c.why === UNJUDGED) return { verdict: "skip", why: "" };
  if (c.match === "exact" || c.match === "likely") return { verdict: "same", why: TIE_WORDS[String(c.tie || "")] || "Same product" };
  if (c.guard) return { verdict: c.guard === "no_tie" || c.guard === "no_brand_likely" ? "close" : "no", why: GUARD_WORDS[c.guard] || "Ruled out" };
  return c.match === "similar" ? { verdict: "close", why: "Lookalike" } : { verdict: "no", why: "Not the same" };
}

const listOf = (value: unknown): Traced[] => (Array.isArray(value) ? (value as Traced[]) : []);
const words = (value: unknown, max: number): string => String(value || "").replace(/[\u2013\u2014]/g, "-").replace(/\s+/g, " ").trim().slice(0, max);
const amount = (value: unknown): number | null => (typeof value === "number" && value > 0 ? value : null);

/** One engine step as the visitor sees it, or null for a step that is nobody's business but ours. */
export function liveEventOf(step: Step, sign: Sign): LiveEvent | null {
  switch (step.step) {
    case "extraction":
      return { t: "read", what: words(step.productName, 80), brand: words(step.brand, 40), price: amount(step.visiblePrice), currency: words(step.currency, 3) };
    case "page":
      return { t: "page", what: words(step.title, 80), img: /^https?:\/\//.test(String(step.image || "")) ? sign(String(step.image)) : "", price: amount(step.price), currency: words(step.currency, 3) };
    case "lens":
    case "escalated": {
      const listings = Number(step.candidates) || 0;
      if (listings === 0) return null;
      return { t: "found", listings, sites: Number(step.sites) || 0, items: listOf(step.top).slice(0, MAX_SHOWN).map(c => itemOf(c, sign)) };
    }
    case "comparing":
      return { t: "compare", items: listOf(step.candidates).map(c => itemOf(c, sign)) };
    case "gate":
      return { t: "judged", items: listOf(step.candidates).map(c => ({ id: idOf(c), ...judgementOf(c) })) };
    case "escalating":
      return { t: "deeper" };
    case "pricing_search":
      return { t: "pricing" };
    case "identified":
      return step.priced && (step.confidence === "exact" || step.confidence === "likely") ? { t: "locked", confidence: step.confidence } : null;
    default:
      return null;
  }
}

/** The same facts, totalled from the finished scan's own record. */
export function evidenceOf(steps: Step[], totalMs: number, sign: Sign): ScanEvidence | null {
  let listings = 0;
  const sites = new Set<string>();
  let siteCount = 0;
  const judged = new Map<string, Traced>();
  let winner = "";
  for (const step of steps) {
    if (step.step === "lens" || step.step === "escalated") {
      listings += Number(step.candidates) || 0;
      siteCount += Number(step.sites) || 0;
    }
    if (step.step === "gate") {
      for (const c of listOf(step.candidates)) {
        if (judgementOf(c).verdict === "skip") continue;
        judged.set(idOf(c), c);
        sites.add(siteOf(c));
      }
    }
    // The listing the answer ended on, not merely one that was confirmed on
    // the way: a dearer copy's logo is no reason to believe this one.
    if (step.step === "identified" && (step.confidence === "exact" || step.confidence === "likely")) winner = idOf(step as Traced);
  }
  if (judged.size === 0) return null;
  const out = [...judged.values()].map(c => ({ c, j: judgementOf(c) })).filter(x => x.j.verdict !== "same");
  const matched = judged.get(winner);
  // Every shop with this very photo: measured in this scan, or in an earlier
  // one (photo-memory.ts). Never a model's opinion that two photos look alike.
  const ladder = steps.findLast(s => s.step === "ladder")?.shops as { site?: unknown; price?: unknown }[] | undefined;
  const shops = (Array.isArray(ladder) ? ladder : [])
    .map(s => ({ site: String(s.site || ""), price: amount(s.price) ?? 0 })).filter(s => s.price > 0);
  return {
    listings: Math.max(listings, judged.size),
    sites: Math.max(siteCount, sites.size),
    compared: judged.size,
    ruledOut: out.length,
    tie: matched && (matched.match === "exact" || matched.match === "likely") ? TIE_WORDS[String(matched.tie || "")] || "" : "",
    seconds: Math.max(1, Math.round(totalMs / 1000)),
    rejected: out.map(x => ({ ...itemOf(x.c, sign), why: x.j.why })).filter(x => x.img).slice(0, 6),
    ...(shops.length > 0 && matched ? { samePhoto: shops.slice(0, 12) } : {}),
  };
}
