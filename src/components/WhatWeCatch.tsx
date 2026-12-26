"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ILLUSTRATIVE_CATCHES, REAL_CATCHES_MINIMUM, type RealCatch } from "@/content/catches";
import { loadLeaderboard } from "@/lib/leaderboard-client";

/**
 * "What we catch", drawn to scale.
 *
 * Eight prices stand next to each other, each as tall as what is asked for
 * it. When the section arrives the red line passes once, and what stays lit
 * is the part the product sells for at the source. One scale for all eight,
 * so the picture is the argument and nothing about it is decoration.
 *
 * Real ledger records once there are enough of them, the labelled
 * illustrative set until then; see src/content/catches.ts. The illustrative
 * set is what renders first, so the section is never empty while the ledger
 * data loads, and it is below the fold, so the swap happens before anyone
 * scrolls to it.
 */
const money = (n: number) => `$${n.toFixed(2)}`;
const amount = (text: string) => Number(/\$([\d.]+)/.exec(text)?.[1] ?? 0);

interface Pillar { key: string; name: string; asked: string; real: string; ask: number; source: number; href?: string }

const ILLUSTRATIVE: Pillar[] = ILLUSTRATIVE_CATCHES.map(c => ({
  key: c.c, name: c.c, asked: c.x, real: c.r, ask: amount(c.x), source: amount(c.r),
}));

function isRealCatch(value: unknown): value is RealCatch {
  const r = value as RealCatch;
  return !!r && typeof r.id === "string" && typeof r.title === "string" && typeof r.category === "string" &&
    [r.retailPrice, r.wholesalePrice, r.savings].every(n => typeof n === "number" && Number.isFinite(n));
}

export default function WhatWeCatch() {
  const [real, setReal] = useState<Pillar[] | null>(null);
  const [cut, setCut] = useState(false);
  const rootRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    let live = true;
    loadLeaderboard<{ catches?: unknown }>()
      .then(data => {
        const catches = Array.isArray(data?.catches) ? data.catches.filter(isRealCatch) : [];
        if (live && catches.length >= REAL_CATCHES_MINIMUM) {
          setReal(catches.slice(0, REAL_CATCHES_MINIMUM).map(r => ({
            key: r.id, name: r.title, asked: money(r.retailPrice), real: `${money(r.wholesalePrice)} real`,
            ask: r.retailPrice, source: r.wholesalePrice, href: `/scan/${r.id}`,
          })));
        }
      })
      .catch(() => { /* the illustrative set stays */ });
    return () => { live = false; };
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setCut(true); obs.disconnect(); } }, { threshold: 0.45 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const pillars = real ?? ILLUSTRATIVE;
  const top = Math.max(...pillars.map(p => p.ask), 1);

  return (
    <section className="band reveal">
      <h2 className="h-big">What we catch</h2>
      <p className="lede">Eight {real ? "scans" : "examples"}. The whole bar is the price asked. The green is what the same thing sells for elsewhere.</p>
      <ol className="sky" ref={rootRef} data-cut={cut || undefined}>
        {pillars.map(p => {
          const inside = (
            <>
              <span className="sky-name">{p.name}</span>
              <span className="sky-bar" aria-hidden="true">
                <span className="sky-body">
                  <i className="sky-ghost" />
                  <i className="sky-story" />
                  <i className="sky-real" />
                  <b className="sky-gap tnum">+{money(p.ask - p.source)}</b>
                </span>
              </span>
              <span className="sky-asked tnum"><s>{/^\S+/.exec(p.asked)?.[0]}</s>{p.asked.replace(/^\S+/, "")}</span>
              <span className="sky-src tnum">{p.real.replace(/ real$/, "")}</span>
            </>
          );
          return (
            <li key={p.key} style={{ "--ask": p.ask / top, "--part": p.ask > 0 ? p.source / p.ask : 0 } as React.CSSProperties}>
              {p.href ? <Link href={p.href}>{inside}</Link> : <div>{inside}</div>}
            </li>
          );
        })}
        <li className="sky-line" aria-hidden="true" />
      </ol>
      {!real && <p className="fine">Illustrative examples.</p>}
    </section>
  );
}
