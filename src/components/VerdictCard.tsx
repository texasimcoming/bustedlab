"use client";

/**
 * VerdictCard: the thing people share. Used on the results page and on every
 * shared scan page.
 *
 * From the top: the product photo, cut at the price the same thing sells for
 * (CutPhoto.tsx), then the verdict across the full width, the markup and the
 * saving, one sentence computed from this scan's own numbers, and the evidence.
 *
 * Three real states, not one fixed shape:
 *  - VERDICT   -> visually verified match. Markup, saving, the cut.
 *  - FINDER    -> a plausible match found, not confirmed identical. The photo
 *                 stays whole and no markup is claimed.
 *  - UNRESOLVED-> nothing verifiable found. No fabricated number, ever.
 */

import { useEffect, useState } from "react";
import { playVerdictTone } from "@/lib/sound";
import { cardLine, evidenceNote, plateLabel } from "@/lib/verdict-copy";
import type { Finish } from "@/components/CardFinish";
import CutPhoto from "@/components/CutPhoto";
import { INK, UNRESOLVED_CONFIG, VERDICT_CONFIG } from "@/lib/verdict-card";

export type VerdictType = "HIGH_MARKUP" | "OVERPRICED" | "FAIR" | "UNVERIFIED";
export type CardMode = "VERDICT" | "FINDER" | "UNRESOLVED";
export type MatchConfidence = "exact" | "likely" | "unverified";

export interface VerdictData {
  verdict: VerdictType;
  mode: CardMode;
  matchConfidence: MatchConfidence;
  retailPrice: number;
  wholesalePrice: number;
  markup: number;
  savings: number;
  productTitle: string;
  productImageUrl?: string;
  productUrl?: string;
  platform?: string;
  retailSource?: "screenshot" | "estimated" | "shopping";
  /**
   * The asking price as the seller showed it, when that was not in US
   * dollars. Every number on the card is in USD; this is printed under the
   * converted asking price so the card never shows a figure in a currency
   * nobody charged.
   */
  retailOriginal?: { amount: number; currency: string; asOf: string };
  /** The card's line, as the scan was given it (src/lib/verdict-voice.ts). */
  remark?: string;
  /** The asking price was typed in by the person scanning. The card says so. */
  priceTyped?: boolean;
  confidence?: "high" | "medium" | "low";
  scanId?: string;
  isDemo?: boolean;
  /**
   * When this scan happened, as epoch milliseconds.
   *
   * Supplied by archived records. Without it the card stamps itself with the
   * current time, which is correct for a scan that just ran and plainly wrong
   * on a permanent page: a verdict shared three months ago would render with
   * today's date on it, and the one artifact whose entire authority rests on
   * being a dated measurement would be quietly lying about when it was taken.
   */
  recordedAt?: number;
}

interface Props {
  data: VerdictData;
  animate?: boolean;
  compact?: boolean;
  /** The colour card or the black one (CardFinish.tsx). Same facts on both. */
  finish?: Finish;
  cardRef?: React.RefObject<HTMLDivElement | null>;
  /**
   * Fire the confirmation tone when the verdict stamps.
   *
   * Defaults to false, and that default is load-bearing. This same component
   * renders shared scan pages, which animate on load with no user gesture
   * behind them. A card that made noise on page load would be hostile, would
   * be blocked by every browser's autoplay policy anyway, and would spend the
   * one sound this product owns on someone who did not ask for it. Only a card
   * that came back from a scan the person actually started passes true.
   */
  sound?: boolean;
}

// html2canvas does not implement text-overflow: ellipsis. The card is
// captured through it to produce the shareable PNG, so a title relying on CSS
// truncation renders in the export as the full string running off the edge of
// the card and clipped mid-glyph. Truncating in JS makes the browser and the
// exported image agree.
function clampTitle(title: string, compact: boolean): string {
  const max = compact ? 58 : 72;
  const clean = (title || "").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).replace(/[\s,;:|-]+$/, "") + "\u2026";
}

/** The two facts share one line, so their size follows how long they are. */
const pairSize = (compact: boolean, ...facts: string[]) =>
  `min(${compact ? 29 : 39}px, calc((100cqw - ${compact ? 36 : 48}px) / ${(facts.join("").length * 0.42 + 0.7).toFixed(2)}))`;

const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function VerdictCard({ data, animate = true, compact = false, finish = "color", cardRef, sound = false }: Props) {
  // Three beats: the photo is read, the verdict lands, the price is cut.
  const [scanned, setScanned] = useState(!animate);
  const [cut, setCut] = useState(!animate);
  const [flash, setFlash] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const isUnresolved = data.mode === "UNRESOLVED";
  const isVerdict = data.mode === "VERDICT";
  const cfg = isUnresolved ? UNRESOLVED_CONFIG : VERDICT_CONFIG[isVerdict ? data.verdict : "UNVERIFIED"];

  // The date comes from the ISO string, so it is UTC as labelled and not the
  // browser's local time. The moment is passed in, never read from the clock
  // during render: Date.now() in a render body returns something different on
  // every re-render, so the stamp on screen could drift away from the stamp in
  // the picture a person saved from it seconds later. The results page pins
  // the moment the scan resolved; an archived page passes the moment it was
  // recorded.
  const iso = data.recordedAt === undefined ? null : new Date(data.recordedAt).toISOString();
  const timestamp = iso ? `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC` : "";

  useEffect(() => {
    if (!animate) return;
    const timers = [
      setTimeout(() => {
        // The card lands here. Colour, slam, flash and tone are one event: a
        // tone that trails the stamp by even 100ms reads as a reaction to the
        // card rather than as part of it.
        setScanned(true);
        setFlash(true);
        if (sound) {
          playVerdictTone(data.mode === "UNRESOLVED" ? "UNVERIFIED" : data.verdict);
          // Felt as well as heard, where the phone allows it: the card
          // landing, then the cut.
          if (data.mode === "VERDICT") navigator.vibrate?.([14, 330, 32]);
        }
      }, 620),
      // The flash runs 90ms in and out, and is unmounted right after so it can
      // never linger as a coloured wash over the page.
      setTimeout(() => setFlash(false), 730),
      setTimeout(() => setCut(true), 960),
    ];
    return () => timers.forEach(clearTimeout);
  }, [animate, sound, data.mode, data.verdict]);

  // A background image cannot report that it failed, so the same address is
  // loaded once on the side.
  useEffect(() => {
    if (!data.productImageUrl) return;
    const probe = new Image();
    probe.onerror = () => setImageFailed(true);
    probe.src = data.productImageUrl;
    return () => { probe.onerror = null; };
  }, [data.productImageUrl]);

  const photo = data.productImageUrl && !imageFailed ? data.productImageUrl : undefined;
  const radius = compact ? 20 : 26;
  const gap = compact ? 18 : 24;
  const black = finish === "black" && !isUnresolved;
  const ink = black ? "#ffffff" : cfg.ink;
  const hair = ink === INK ? "rgba(11,10,16,0.24)" : "rgba(255,255,255,0.34)";
  const markup = `${data.markup > 9999 ? "9999+" : data.markup.toLocaleString("en-US")}% markup`;
  const apart = data.verdict === "FAIR" ? `${usd(data.savings)} apart` : `Save ${usd(data.savings)}`;
  const show = (delay: number): React.CSSProperties => ({ opacity: cut ? 1 : 0, transition: `opacity 0.25s ease ${delay}s` });

  return (
    <>
      {/* One frame of the verdict's colour across the screen. */}
      {flash && (
        <div className="verdict-flash" style={{ position: "fixed", top: 0, right: 0, bottom: 0, left: 0, zIndex: 9998, background: cfg.field, pointerEvents: "none", opacity: 0 }} />
      )}
      {/* What is saved as a picture. The room around the card is for the piece
          that comes off it, which would otherwise be cropped; the negative
          margin gives the same room back to the page. */}
      <div ref={cardRef} style={{ padding: "24px 16px 8px", margin: "-8px -16px 0" }}>
        <div
          className={scanned ? "verdict-slam" : ""}
          style={{ position: "relative", fontFamily: "var(--font-sans), sans-serif", containerType: "inline-size", color: ink }}
        >
          {!isUnresolved && (
            <div style={{ position: "relative" }}>
              <CutPhoto data={data} palette={cfg} photo={photo} height={compact ? 262 : 372} radius={radius} cut={cut} />
              {!scanned && (
                <div className="card-reading" style={{ position: "absolute", left: "-10px", right: "-10px", top: 0, height: "3px", background: "#ffffff", boxShadow: "0 0 16px 3px rgba(187,166,255,0.9)", pointerEvents: "none" }} />
              )}
            </div>
          )}

          {/* The black card's edge is this gradient showing round a slightly
              smaller panel, because a gradient border is not something
              html2canvas can draw. */}
          <div style={{ padding: black ? "0 2px 2px" : 0, borderRadius: `0 0 ${radius}px ${radius}px`, background: black ? "linear-gradient(100deg, #8a6ff0 0%, #43d9ff 28%, #ffffff 46%, #ff5db1 68%, #ffc414 100%)" : "transparent" }}>
          <div style={{
            background: !scanned ? "#17151f" : black ? INK : cfg.field,
            borderRadius: isUnresolved ? `${radius}px` : `0 0 ${radius - (black ? 2 : 0)}px ${radius - (black ? 2 : 0)}px`,
            padding: `${compact ? 12 : 16}px ${gap}px ${compact ? 16 : 20}px`,
          }}>
            <div style={{
              fontSize: cfg.size, fontFamily: "var(--font-display), sans-serif", fontWeight: 900, letterSpacing: "-0.012em", lineHeight: "0.96", whiteSpace: "nowrap", marginLeft: "-0.02em",
              color: black ? (cfg.field === "#e5132b" ? "#ff2f45" : cfg.field) : cfg.ink, opacity: scanned ? 1 : 0,
            }}>{cfg.label}</div>

            {isUnresolved ? (
              <div style={{ fontSize: compact ? "15px" : "17px", lineHeight: "1.5", marginTop: "10px", paddingBottom: "18px", textWrap: "balance" }}>
                We could not prove what this is, so we show no price.
              </div>
            ) : (
              <>
                {isVerdict && (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: compact ? "8px" : "12px", fontSize: pairSize(compact, markup, apart), whiteSpace: "nowrap", fontFamily: "var(--font-display), sans-serif", fontWeight: 900, letterSpacing: "-0.005em", lineHeight: "1.1", ...show(0.45) }}>
                    <div>{markup}</div>
                    <div>{apart}</div>
                  </div>
                )}
                <div style={{ fontSize: compact ? "15px" : "17px", fontWeight: 500, lineHeight: "1.42", textWrap: "balance", marginTop: compact ? "8px" : "10px", ...show(0.5) }}>
                  {cardLine(data)}
                </div>

                <div style={{ borderTop: `1px solid ${hair}`, marginTop: compact ? "14px" : "18px", paddingTop: compact ? "11px" : "14px", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "14px", ...show(0.55) }}>
                  <div style={{ fontSize: compact ? "12.5px" : "14px", fontWeight: 600, lineHeight: "1.4", minWidth: 0, wordBreak: "break-word" }}>{clampTitle(data.productTitle, compact)}</div>
                  <div style={{ flexShrink: 0, border: `1.5px solid ${ink}`, borderRadius: "6px", padding: "3px 7px", fontSize: "11px", fontWeight: 700, lineHeight: "14px", letterSpacing: "0.03em", whiteSpace: "nowrap" }}>
                    {plateLabel(data.mode, data.matchConfidence)}
                  </div>
                </div>
                <div style={{ fontSize: "11px", fontWeight: 500, lineHeight: "1.45", textWrap: "pretty", marginTop: "7px", ...show(0.55) }}>
                  {evidenceNote(data.mode, data.matchConfidence)}
                </div>
              </>
            )}

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", marginTop: compact ? "13px" : "17px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                {/* The brand mark itself, same-origin so the saved image carries it. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo-120.webp" alt="" width={26} height={26} style={{ display: "block", width: "26px", height: "26px", borderRadius: "7px" }} />
                <div style={{ fontSize: compact ? "min(20px, 5.6cqw)" : "23px", fontFamily: "var(--font-display), sans-serif", fontWeight: 900, letterSpacing: "0", lineHeight: "26px" }}>bustedlab.com</div>
              </div>
              {/* The results page pins its moment in a state initialiser, which
                  runs once on the server and once on the client and can
                  straddle a minute between the two. */}
              <div style={{ fontVariantNumeric: "tabular-nums", fontSize: "11px", fontWeight: 500, lineHeight: "14px", textAlign: "right", whiteSpace: "nowrap" }} suppressHydrationWarning>
                {data.isDemo ? "EXAMPLE" : timestamp}
                {data.scanId && <div>{data.scanId}</div>}
              </div>
            </div>
          </div>
          </div>
        </div>
      </div>
    </>
  );
}
