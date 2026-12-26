import type { Metadata } from "next";
import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import { unstable_cache } from "next/cache";
import { getIndexEntries, getRecordsSince, countByCategory, CATEGORIES, type IndexEntry } from "@/lib/redis";
import { VERDICT_COLOR, VERDICT_LABEL } from "@/lib/scan-record-view";

/**
 * THE PUBLIC INDEX, served at /the-index.
 *
 * NOT at /index, and this is not a preference. Next.js normalizes the request
 * path /index to / before routing, a behaviour inherited from the Pages Router
 * where pages/index.js was the root. An app/index/page.tsx builds without
 * complaint, appears in the route manifest, and is then unreachable forever:
 * every request to /index silently renders the homepage instead. The page
 * would have shipped, indexed nothing, and looked like it worked.
 *
 * The ledger was write-only. Every measurement the engine made was stored and
 * then seen by exactly one person, which is a dataset that persuades nobody
 * and proves nothing. This is the page that makes it an instrument: the
 * steepest markups measured in the last thirty days, ranked, filterable, every
 * row linking to the permanent record behind it.
 *
 * It is also the search surface. Each row is a real product someone is
 * Googling right now to find out whether they are being overcharged, and each
 * one links to a page that answers exactly that question with a measurement
 * rather than an opinion. That is an SEO engine that cannot be bought, only
 * accumulated.
 *
 * Nothing on this page is generated, seeded or illustrative. Every row is a
 * verified scan record. When the ledger is empty, the page says so.
 */

// Rendered per request, like every page, for its CSP nonce. The ledger
// reads behind it are cached below, so a traffic spike does not reach Redis.
const WINDOW_DAYS = 30;

const cachedIndex = unstable_cache(
  async (category?: string) => getIndexEntries({ days: WINDOW_DAYS, category, limit: 60 }),
  ["public-index"],
  { revalidate: 60 }
);

const cachedCategoryCounts = unstable_cache(
  async () => {
    const records = await getRecordsSince(Date.now() - WINDOW_DAYS * 86400000);
    return countByCategory(records.filter(r => !r.cached));
  },
  ["public-index-categories"],
  { revalidate: 300 }
);

export const metadata: Metadata = {
  title: "The Index: every markup we have measured",
  description:
    "A live index of the steepest product markups measured in the last 30 days. Real prices, real sources, every entry backed by a permanent scan record.",
  alternates: { canonical: "/the-index" },
  // A page's own openGraph replaces the site's, image included, so the image
  // is named here: without it a shared link to The Index had no preview.
  openGraph: {
    title: "The Index: every markup we have measured",
    description: "The steepest product markups measured in the last 30 days. Every entry is a real scan.",
    url: "/the-index",
    type: "website",
    images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "BustedLab. They built the price. We built the scanner." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "The Index: every markup we have measured",
    description: "The steepest product markups measured in the last 30 days. Every entry is a real scan.",
    images: ["/opengraph-image.jpg"],
  },
};

type Props = { searchParams: Promise<{ category?: string }> };

function Row({ entry, rank }: { entry: IndexEntry; rank: number }) {
  const color = VERDICT_COLOR[entry.verdict];
  return (
    <Link href={`/scan/${entry.id}`} className="row">
      <span className="row-n">{rank}</span>
      <span className="row-t">
        {entry.title}
        <small>
          <span style={{ color }}>{VERDICT_LABEL[entry.verdict]}</span>
          <span className="tnum">${entry.retailPrice.toFixed(2)} asked, ${entry.wholesalePrice.toFixed(2)} elsewhere</span>
          {entry.scanCount > 1 && <span>scanned {entry.scanCount} times</span>}
        </small>
      </span>
      <span className="row-v" style={{ color }}>{entry.markup.toLocaleString("en-US")}%<small>markup</small></span>
    </Link>
  );
}

export default async function IndexPage({ searchParams }: Props) {
  const { category: raw } = await searchParams;
  const category = raw && (CATEGORIES as readonly string[]).includes(raw) ? raw : undefined;

  const [entries, counts] = await Promise.all([
    cachedIndex(category),
    cachedCategoryCounts(),
  ]);

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const available = CATEGORIES.filter(c => (counts[c] || 0) > 0);

  return (
    <main style={{ position: "relative", zIndex: 1, minHeight: "100vh", fontFamily: "var(--font-sans), sans-serif" }}>
      <div className="page-light" aria-hidden="true" />
      <SiteNav here="index">
        <Link href="/" className="btn-primary nav-scan">Scan a product</Link>
      </SiteNav>

      <div className="page">
        <div className="label">
          The Index, last {WINDOW_DAYS} days
        </div>

        <h1 className="balance" style={{
          fontFamily: "var(--font-display), sans-serif", fontSize: "clamp(42px,11vw,72px)",
          fontWeight: "900", letterSpacing: "-0.008em", lineHeight: "0.96",
          color: "var(--text)", marginBottom: "18px",
        }}>
          Everything we have caught
        </h1>

        <p style={{ fontSize: "17px", color: "var(--text-2)", lineHeight: "1.55", marginBottom: "28px", maxWidth: "46ch" }}>
          {total > 0
            ? `${total.toLocaleString()} scan${total === 1 ? "" : "s"} in the last ${WINDOW_DAYS} days, highest markup first. Open any row to see the proof.`
            : `Every scan with a verdict lands here. Nothing on this page is made up, so it stays empty until there is one.`}
        </p>

        {available.length > 0 && (
          <div className="chips" style={{ marginBottom: "24px" }}>
            <Link href="/the-index" className="chip" data-on={!category || undefined}>All {total}</Link>
            {available.map(c => (
              <Link key={c} href={`/the-index?category=${c}`} className="chip" data-on={category === c || undefined}>{c} {counts[c]}</Link>
            ))}
          </div>
        )}

        {entries.length > 0 ? (
          <div className="rows">
            {entries.map((e, i) => <Row key={e.id} entry={e} rank={i + 1} />)}
          </div>
        ) : (
          <div className="card" style={{ borderRadius: "18px", padding: "34px 24px", textAlign: "center" }}>
            <div style={{
              fontFamily: "var(--font-display), sans-serif", fontWeight: 900, fontSize: "28px", lineHeight: 1,
              color: "var(--text)", marginBottom: "12px",
            }}>
              Nothing here yet
            </div>
            <p style={{ fontSize: "15px", color: "var(--text-2)", lineHeight: "1.5", marginBottom: "24px" }}>
              {category
                ? "No scans in this category yet."
                : "The first confirmed verdict will open the list."}
            </p>
            <Link href="/" className="btn-primary" style={{
              display: "inline-block", padding: "13px 28px", borderRadius: "14px",
              fontSize: "14.5px", textDecoration: "none",
            }}>
              Add the first one
            </Link>
          </div>
        )}

        {/* An empty index already asks for the first scan above; it does not ask twice. */}
        {entries.length > 0 && (
          <div className="offer-card" style={{ marginTop: "48px", borderRadius: "20px", padding: "40px 20px 36px" }}>
            <h2 style={{
              fontFamily: "var(--font-display), sans-serif", fontSize: "36px", fontWeight: "900", lineHeight: "1",
              marginBottom: "12px", textWrap: "balance", color: "var(--text)",
            }}>
              Your product is not on this list yet
            </h2>
            <p style={{ color: "var(--text-2)", fontSize: "15px", lineHeight: "1.5", marginBottom: "24px" }}>
              Drop a link or a screenshot. If it finds a markup, it lands here.
            </p>
            <Link href="/" className="btn-primary" style={{
              display: "inline-block", padding: "14px 32px", borderRadius: "14px",
              fontSize: "15px", textDecoration: "none",
            }}>
              Scan a product
            </Link>
          </div>
        )}

        <p style={{ fontSize: "12px", color: "var(--text-3)", lineHeight: "1.6", marginTop: "36px", maxWidth: "72ch" }}>
          Every entry is a real scan record. Market analysis based on publicly available listings at the
          time of each scan; prices change. Results are editorial market analysis, not verified statements
          about any specific product or brand.{" "}
          <Link href="/terms" style={{ color: "var(--accent-bright)", textDecoration: "underline" }}>Terms</Link>
        </p>
      </div>
      <SiteFooter />
    </main>
  );
}
