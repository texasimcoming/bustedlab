/**
 * One finished scan as the ledger keeps it. The scan route writes what people
 * scan and the hunt writes what the machine scans (hunt.ts); both records are
 * made here, so a page cannot tell which one it is showing by what is missing.
 */
import type { ProvenFacts } from "@/lib/brain";
import type { ScanRecord } from "@/lib/redis";
import type { ScanResult } from "@/lib/scan";

export const provenBy = (result: ScanResult): ProvenFacts => ({ tie: result.evidence?.tie || undefined, samePhoto: result.evidence?.samePhoto, offers: result.offers });

/** The facts the card's line is written from. */
export const lineFacts = (result: ScanResult) => ({
  verdict: result.mode === "VERDICT" ? result.analysis.verdict : ("UNVERIFIED" as const),
  retailPrice: result.analysis.retailEstimate, wholesalePrice: result.sourceProduct.price,
  matchConfidence: result.matchConfidence, priceTyped: result.analysis.priceTyped, retailOriginal: result.analysis.retailOriginal,
});

export function ledgerEntry(result: ScanResult, extra: { id: string; productKey: string; cached: boolean; remark?: string; hunted?: boolean }): ScanRecord {
  return {
    id: extra.id,
    ts: Date.now(),
    title: result.sourceProduct.title,
    category: result.category || "other",
    retailPrice: result.analysis.retailEstimate,
    wholesalePrice: result.sourceProduct.price,
    markup: result.analysis.markup,
    savings: result.analysis.savings,
    verdict: result.analysis.verdict as ScanRecord["verdict"],
    confidence: result.analysis.confidence,
    matchConfidence: result.matchConfidence,
    platform: result.sourceProduct.platform,
    // The source listing, never the retail URL that was scanned. See the note
    // on the ledger in src/lib/redis.ts.
    sourceUrl: result.sourceProduct.productUrl,
    imageUrl: result.sourceProduct.imageUrl,
    productKey: extra.productKey,
    cached: extra.cached,
    ...(extra.remark ? { remark: extra.remark } : {}),
    proof: provenBy(result),
    ...(result.analysis.priceTyped ? { priceTyped: true } : {}),
    ...(result.analysis.retailOriginal ? { retailOriginal: result.analysis.retailOriginal } : {}),
    ...(extra.hunted ? { hunted: true } : {}),
  };
}
