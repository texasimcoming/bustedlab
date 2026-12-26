import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import { unstable_cache } from "next/cache";
import { getScanRecord, getProductAggregate, getRecentRecords, type ScanRecord } from "@/lib/redis";
import { recordToVerdictData, recordHeadline, VERDICT_COLOR, VERDICT_LABEL } from "@/lib/scan-record-view";
import SharedVerdict from "@/components/SharedVerdict";
import WorthIt from "@/components/WorthIt";
import ViewBeacon from "@/components/ViewBeacon";
import { conversionNote } from "@/lib/verdict-copy";

/**
 * THE PERMANENT PAGE.
 *
 * Before this existed, a shared verdict was a PNG. A PNG cannot be clicked,
 * cannot be indexed, cannot be attributed and cannot lead anywhere, so the
 * growth loop terminated at the exact moment it was working: someone posts
 * their BUSTED card, thousands of people see it, and not one of them has a
 * path back to the scanner. The loop leaked at its last step.
 *
 * Every verified verdict now has an address. The share sheet carries a link
 * alongside the image, the link opens THIS page with THAT verdict rendered,
 * the link preview shows a generated card specific to this scan rather than a
 * generic marketing image, and the page ends in a scanner. Every share becomes
 * an entry point, and the ledger generates indexable pages from real
 * measurements at a rate no content team can match.
 *
 * Records are immutable, so the record is cached for an hour (below). The page
 * itself renders per request, because every page carries a fresh CSP nonce
 * (src/proxy.ts), but a card that goes viral still costs one Redis read per
 * hour, not one per visitor.
 */

export const dynamicParams = true;

// ── Read-through caching, and it is a cost decision rather than a nicety. ──
//
// A ledger record is immutable: once written it never changes. Without this,
// every visitor to a shared card costs one Redis round trip, so a single post
// that does what this product is designed to do turns a viral moment into a
// per-impression bill and a per-impression latency. The page renders per
// request (it carries a CSP nonce), so the data is cached explicitly.
//
// One hour on the record (immutable, so the number is arbitrary and could be
// far longer) and five minutes on the recent-findings rail, which is shared
// across every scan page and therefore the single hottest read on the site.
const cachedRecord = unstable_cache(
  async (id: string) => getScanRecord(id),
  ["scan-record"],
  { revalidate: 3600, tags: ["scan-record"] }
);

const cachedAggregate = unstable_cache(
  async (productKey: string) => getProductAggregate(productKey),
  ["scan-aggregate"],
  { revalidate: 600 }
);

const cachedRecent = unstable_cache(
  async () => getRecentRecords(6),
  ["scan-recent"],
  { revalidate: 300 }
);

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const record = await cachedRecord(id);

  if (!record) {
    return { title: "Scan not found", robots: { index: false, follow: false } };
  }

  const headline = recordHeadline(record);
  const description =
    record.verdict === "FAIR"
      ? `Scan record: the matched product lists at $${record.wholesalePrice.toFixed(2)} against a $${record.retailPrice.toFixed(2)} asking price. Scan any product at BustedLab.`
      : `Scan record: the matched product lists at $${record.wholesalePrice.toFixed(2)}. The asking price was $${record.retailPrice.toFixed(2)}. Gap of $${record.savings.toFixed(2)}.`;

  return {
    title: headline,
    description: record.priceTyped ? `${description} The asking price was typed in by the person who scanned it.` : description,
    // Anyone can type any price, so these pages are for sharing, not for search engines.
    ...(record.priceTyped ? { robots: { index: false, follow: true } } : {}),
    alternates: { canonical: `/scan/${id}` },
    openGraph: {
      title: headline,
      description,
      url: `/scan/${id}`,
      type: "article",
      // opengraph-image.tsx in this folder generates the card for THIS scan.
    },
    twitter: { card: "summary_large_image", title: headline, description },
  };
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="card" style={{ borderRadius: "14px", padding: "18px 18px 16px" }}>
      <div style={{
        fontSize: "13px", color: "var(--text-3)", marginBottom: "8px",
      }}>{label}</div>
      <div style={{
        fontFamily: "var(--font-display), sans-serif", fontSize: "28px", fontWeight: "900",
        color: color || "var(--text)", lineHeight: "1", fontVariantNumeric: "tabular-nums",
      }}>{value}</div>
    </div>
  );
}

function RelatedRow({ record }: { record: ScanRecord }) {
  return (
    <Link href={`/scan/${record.id}`} className="row">
      <span className="row-t">{record.title}</span>
      <span className="row-v" style={{ color: VERDICT_COLOR[record.verdict] }}>{record.verdict === "FAIR" ? "Fair" : <>${record.savings.toFixed(2)}<small>too much</small></>}</span>
    </Link>
  );
}

export default async function ScanPage({ params }: Props) {
  const { id } = await params;
  const record = await cachedRecord(id);
  if (!record) notFound();

  const [aggregate, recent] = await Promise.all([
    cachedAggregate(record.productKey),
    cachedRecent(),
  ]);

  const related = recent.filter(r => r.id !== record.id).slice(0, 4);
  const scannedAt = new Date(record.ts).toISOString();
  const timestamp = `${scannedAt.slice(0, 10)} ${scannedAt.slice(11, 19)} UTC`;

  // Only surfaced once a product has genuinely been scanned more than once.
  // "Scanned 1 time" is noise, and an average built from one sample is not an
  // average.
  const repeatScans = aggregate && aggregate.count > 1 ? aggregate : null;

  return (
    <main style={{ position: "relative", zIndex: 1, minHeight: "100vh", fontFamily: "var(--font-sans), sans-serif" }}>
      <div className="page-light" aria-hidden="true" />
      <SiteNav>
        <Link href="/" className="btn-primary nav-scan">Scan a product</Link>
      </SiteNav>

      <div style={{ maxWidth: "520px", margin: "0 auto", padding: "28px 20px 72px", position: "relative", zIndex: 2 }}>
        <div className="label" style={{ marginBottom: "20px" }}>
          Someone scanned this
        </div>

        <SharedVerdict data={recordToVerdictData(record)} />
        {record.priceTyped && (
          <p style={{ fontSize: "13px", color: "var(--text-2)", textAlign: "center", margin: "12px 0 0", lineHeight: "1.5" }}>
            The asking price was typed in by the person who scanned it.
          </p>
        )}
        {/* The top of the share loop's funnel: a shared verdict was opened. */}
        <ViewBeacon event="shared_viewed" />

        <WorthIt id={record.id} asking={record.retailPrice} listed={record.wholesalePrice} />

        {/* The next step for someone who arrived on a shared card: their own
            scan, straight under the card they came for. */}
        <div className="offer-card" style={{ marginTop: "20px", padding: "32px 20px 20px", borderRadius: "20px", position: "relative", zIndex: 1 }}>
          <h2 className="balance" style={{
            fontFamily: "var(--font-display), sans-serif", fontSize: "32px", fontWeight: "900", lineHeight: "1",
            marginBottom: "12px", color: "var(--text)",
          }}>
            Check the one you were about to buy
          </h2>
          <p style={{ color: "var(--text-2)", fontSize: "15px", lineHeight: "1.5", marginBottom: "22px" }}>
            Drop a link or a screenshot. Two free scans a day, no account.
          </p>
          <Link href="/" className="btn-primary" style={{
            display: "flex", alignItems: "center", justifyContent: "center", width: "100%", minHeight: "54px",
            padding: "15px 30px", borderRadius: "16px", fontSize: "16px", textDecoration: "none",
          }}>
            Scan a product
          </Link>
        </div>

        {/* Its own layer, so the card's drop shadow does not paint over it. */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginTop: "20px", position: "relative", zIndex: 1 }}>
          <Stat label={record.priceTyped ? "They ask, typed in" : "They ask"} value={`$${record.retailPrice.toFixed(2)}`} color="#ff6b79" />
          <Stat label="Sells for elsewhere" value={`$${record.wholesalePrice.toFixed(2)}`} color="#10d9a0" />
          <Stat label="Markup" value={`${record.markup.toLocaleString()}%`} color={VERDICT_COLOR[record.verdict]} />
          <Stat label="Difference" value={`$${record.savings.toFixed(2)}`} color={VERDICT_COLOR[record.verdict]} />
        </div>
        {record.retailOriginal && (
          <p style={{ fontSize: "13px", color: "var(--text-3)", textAlign: "center", marginTop: "14px", lineHeight: 1.5 }}>
            {conversionNote(record.retailOriginal)}
          </p>
        )}

        <div style={{
          marginTop: "10px", padding: "20px 18px", borderRadius: "14px",
          background: "rgba(255,255,255,0.02)", border: "1px solid var(--border)",
          display: "flex", flexDirection: "column", gap: "12px",
        }}>
          {[
            ["Verdict", VERDICT_LABEL[record.verdict]],
            ["Category", record.category ? record.category[0].toUpperCase() + record.category.slice(1) : "Other"],
            ["Found on", record.platform || "Another shop"],
            ["Scanned", timestamp],
            ...(repeatScans
              ? ([[
                  "Times scanned",
                  `${repeatScans.count.toLocaleString()}, averaging ${Math.round(repeatScans.sumMarkup / repeatScans.count).toLocaleString()}% markup`,
                ]] as [string, string][])
              : []),
          ].map(([label, value]) => (
            <div key={label} style={{ display: "flex", justifyContent: "space-between", gap: "14px", fontSize: "14px" }}>
              <span style={{
                color: "var(--text-3)",
              }}>{label}</span>
              <span style={{ color: "var(--text-2)", textAlign: "right" }}>{value}</span>
            </div>
          ))}
        </div>

        {record.sourceUrl && (
          <a
            href={record.sourceUrl}
            target="_blank"
            rel="noopener noreferrer nofollow"
            style={{
              display: "block", width: "100%", padding: "16px", borderRadius: "14px",
              fontSize: "14.5px", textAlign: "center", textDecoration: "none", fontWeight: "500",
              marginTop: "10px", color: "var(--text-2)", border: "1px solid var(--border-mid)", background: "rgba(255,255,255,0.02)",
            }}
          >
            See the cheaper listing
          </a>
        )}

        {related.length > 0 && (
          <div style={{ marginTop: "48px" }}>
            <div className="label">
              Scanned lately
            </div>
            <div className="rows">
              {related.map(r => <RelatedRow key={r.id} record={r} />)}
            </div>
          </div>
        )}

        <p style={{
          fontSize: "12px", color: "var(--text-3)", lineHeight: "1.6",
          marginTop: "36px", textAlign: "center",
        }}>
          Market analysis based on publicly available listings for the identified product at the
          time of the scan. Prices change. Results are editorial market analysis, not verified
          statements about any specific product or brand.{" "}
          <Link href="/terms" style={{ color: "var(--accent-bright)", textDecoration: "underline" }}>Terms</Link>
        </p>
      </div>
      <SiteFooter />
    </main>
  );
}
