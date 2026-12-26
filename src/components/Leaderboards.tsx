"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { loadLeaderboard } from "@/lib/leaderboard-client";

/**
 * THE BOARDS.
 *
 * Three things the dataset can say that a lookup tool cannot say at all: what
 * everyone is checking this week, the worst thing ever measured, and which
 * corner of the consumer economy carries the steepest spread. Numbers like
 * these are the reason a visitor stops and reads instead of scanning once and
 * leaving, because they are evidence of a machine that has been watching for a
 * while rather than a form that answers a question.
 *
 * Every figure is read from the ledger. Nothing here is seeded, and a board
 * with no data behind it does not render at all: an empty leaderboard tells a
 * visitor exactly how new this is, which is the one thing the brand cannot
 * afford to say.
 */

interface TrendingRow { title: string; scans: number; maxMarkup: number; id: string }
interface MarkupRow { title: string; markup: number; savings: number; id: string }
interface CategoryRow { category: string; averageMarkup: number; count: number }

interface Boards {
  ledgerSize: number;
  trending: TrendingRow[];
  topMarkup: MarkupRow[];
  categories: CategoryRow[];
}

type BoardKey = "markup" | "trending" | "category";

const TABS: { key: BoardKey; label: string }[] = [
  { key: "markup", label: "Worst ever" },
  { key: "trending", label: "Checked most" },
  { key: "category", label: "By category" },
];

function Row({ n, title, note, value, unit, color, href }: {
  n: number; title: string; note?: string; value: string; unit?: string; color?: string; href?: string;
}) {
  const inside = (
    <>
      <span className="row-n">{n}</span>
      <span className="row-t">{title}{note && <small>{note}</small>}</span>
      <span className="row-v" style={{ color }}>{value}{unit && <small>{unit}</small>}</span>
    </>
  );
  return href ? <Link href={href} className="row">{inside}</Link> : <div className="row">{inside}</div>;
}

export default function Leaderboards() {
  const [boards, setBoards] = useState<Boards | null>(null);
  const [tab, setTab] = useState<BoardKey>("markup");

  useEffect(() => {
    let cancelled = false;
    loadLeaderboard<Boards>()
      .then(data => { if (!cancelled) setBoards(data); })
      .catch(() => { /* no boards, no section */ });
    return () => { cancelled = true; };
  }, []);

  if (!boards) return null;

  const has: Record<BoardKey, boolean> = {
    markup: boards.topMarkup?.length > 0,
    trending: boards.trending?.length > 0,
    category: boards.categories?.length > 0,
  };
  const usable = TABS.filter(t => has[t.key]);
  if (usable.length === 0) return null;

  const active = has[tab] ? tab : usable[0].key;

  return (
    <section className="band reveal">
      <h2 className="h-big">The leaderboard</h2>
      <p className="lede">
        {active === "trending"
          ? "Most checked this week. Resets Monday."
          : active === "category"
            ? "The average markup in each category, once it has five scans."
            : "Real scans, highest markup first. Each product once."}
      </p>
      {/* One board needs no tab: a lone button that changes nothing is a puzzle. */}
      {usable.length > 1 ? (
        <div className="chips" style={{ margin: "32px 0 20px" }}>
          {usable.map(t => (
            <button key={t.key} type="button" onClick={() => setTab(t.key)} className="chip" style={{ textTransform: "none" }} data-on={active === t.key || undefined} aria-pressed={active === t.key}>
              {t.label}
            </button>
          ))}
        </div>
      ) : <div style={{ height: "32px" }} />}

      <div className="rows">
        {active === "markup" && boards.topMarkup.map((r, i) => (
          <Row key={r.id} n={i + 1} href={`/scan/${r.id}`} title={r.title} value={`${r.markup.toLocaleString("en-US")}%`} color="#ff5a6b" />
        ))}
        {active === "trending" && boards.trending.map((r, i) => (
          <Row key={r.id || r.title} n={i + 1} href={r.id ? `/scan/${r.id}` : undefined} title={r.title} value={r.scans.toLocaleString("en-US")} unit={r.scans === 1 ? "scan" : "scans"} />
        ))}
        {active === "category" && boards.categories.map((r, i) => (
          <Row key={r.category} n={i + 1} title={r.category[0].toUpperCase() + r.category.slice(1)} note={`${r.count} measured`} value={`${r.averageMarkup.toLocaleString("en-US")}%`} unit="average" />
        ))}
      </div>

      <p className="fine"><Link href="/the-index" className="link-btn" style={{ fontSize: "14.5px" }}>See the full index</Link></p>
    </section>
  );
}
