"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EXAMPLE_SCANS } from "@/content/examples";

/**
 * THE HERO: ONE SCAN, IN YOUR HAND.
 *
 * A hand, a phone, and the post everyone has seen. Two pictures lie exactly on
 * top of each other, the post and the verdict on it, and a red line crosses the
 * glass and uncovers the second. The introduction film has the same shot, so
 * somebody who arrives from a clip of it lands where they left off.
 *
 * It plays once from the first paint, in CSS (globals.css, "THE HERO SCAN").
 * Then it belongs to the visitor: a mouse moves the line, a tap runs it again.
 * Reduced motion gets the verdict, still.
 *
 * The two screens are pictures of the first example, made by film/hero.py
 * and film/photo.py. If the first entry in src/content/examples.ts
 * changes, make them again.
 */
const PHOTO = "/film/hero";
const WIDTHS = [560, 840, 1200];
const DONE = 1.2;
const money = (n: number) => `$${n.toFixed(2)}`;
// The files are named for the width of the box; the picture is 1.3 times as wide.
const srcSet = (state: "a" | "b") => WIDTHS.map(w => `${PHOTO}-${state}-${w}.webp ${w * 1.3}w`).join(", ");
const SIZES = "(min-width: 1100px) 832px, (min-width: 600px) 560px, 500px";

export default function HeroScan() {
  const ex = EXAMPLE_SCANS[0];
  const rootRef = useRef<HTMLButtonElement>(null);
  const verdictRef = useRef<HTMLImageElement>(null);
  const [run, setRun] = useState(0);

  const replay = useCallback(() => {
    const el = rootRef.current;
    if (!el) return;
    el.removeAttribute("data-held");
    el.style.removeProperty("--p");
    setRun(r => r + 1);
  }, []);

  // On a slow connection the line can cross before the verdict has arrived.
  // Then the scan is run once more, when there is something to uncover.
  useEffect(() => {
    const img = verdictRef.current;
    if (!img || img.complete) return;
    img.addEventListener("load", replay, { once: true });
    return () => img.removeEventListener("load", replay);
  }, [replay]);

  const hold = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const box = el.getBoundingClientRect();
    const p = ((e.clientY - box.top) / box.height - 0.076) / 0.8;
    el.setAttribute("data-held", "");
    el.style.setProperty("--p", Math.max(0, Math.min(1.02, p)).toFixed(3));
  };
  const release = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.currentTarget.hasAttribute("data-held")) e.currentTarget.style.setProperty("--p", String(DONE));
  };

  return (
    <figure className="sc">
      <button
        ref={rootRef}
        type="button"
        className="sc-phone"
        data-run={run % 2}
        onPointerMove={hold}
        onPointerLeave={release}
        onClick={e => { if ((e.nativeEvent as PointerEvent).pointerType !== "mouse") replay(); }}
        aria-label="Run this scan again"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${PHOTO}-a-840.webp`} srcSet={srcSet("a")} sizes={SIZES} width={1560} height={1560} alt="" fetchPriority="high" decoding="async" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={verdictRef} className="sc-verdict" src={`${PHOTO}-b-840.webp`} srcSet={srcSet("b")} sizes={SIZES} width={1560} height={1560} alt="" decoding="async" />
        <span className="sc-line" aria-hidden="true" />
      </button>

      <p className="sc-note" aria-hidden="true">{ex.scanned ? <><span>Real scan, {ex.scanned}.</span> <span>Prices before shipping.</span></> : `Example: ${ex.label.toLowerCase()}`}</p>

      <figcaption className="sr-only">
        {ex.scanned ? `A real scan from ${ex.scanned}` : "Example scan"} of {ex.title}: asking {money(ex.asking)}, sold elsewhere for {money(ex.source)}, a {ex.markup}% markup, verdict busted. Prices before shipping.
      </figcaption>
    </figure>
  );
}
