"use client";

/**
 * VerdictCard: the thing people share. Used on the results page and on every
 * shared scan page.
 *
 * A slab of glass with the product in it. A line of light reads it from the
 * top, turning what it passes into an engraving, and stops at the price the
 * same thing sells for. There the slab is cut, the verdict lands, and the part
 * somebody added comes loose. What is printed on it is in card-face.ts, the
 * glass and the light in card-slab.ts.
 *
 * Three real states, not one fixed shape:
 *  - VERDICT   -> visually verified match. Markup, saving, the cut.
 *  - FINDER    -> a plausible match found, not confirmed identical. The photo
 *                 stays whole and no markup is claimed.
 *  - UNRESOLVED-> nothing verifiable found. No fabricated number, ever.
 *
 * Every place the card goes gets its own drawing, never a screenshot of this
 * one: see `picture`.
 */

import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { Finish } from "@/components/CardFinish";
import { drawFace, paintFlat, type Face } from "@/lib/card-face";
import { cardFacts, cardInWords } from "@/lib/card-facts";
import { makeSlab, REST, type Pose, type Slab } from "@/lib/card-slab";
import { clamp, ease, loadPicture, mix } from "@/lib/gl";
import { playVerdictTone } from "@/lib/sound";
import { evidenceNote } from "@/lib/verdict-copy";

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
   * dollars. Every number on the card is in USD; this is printed beside the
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
   * When this scan happened, as epoch milliseconds. Supplied by archived
   * records too: a verdict shared three months ago must carry its own date,
   * never today's.
   */
  recordedAt?: number;
}

/**
 * Where the card can go, and the drawing each place gets:
 *  - post:  4 to 5 at 2160 by 2700. The tallest picture a feed or a chat shows
 *           whole, and the square a camera roll cuts from its middle still has
 *           the word, both prices and the address.
 *  - story: 1080 by 1920, the card clear of what the apps lay over the top and
 *           the bottom.
 *  - print: the card flat on white paper at 600 dots an inch, with no light
 *           effects, because paper has none.
 */
export type PictureKind = "post" | "story" | "print";
export interface CardHandle { picture: (kind: PictureKind) => Promise<HTMLCanvasElement | null> }

interface Props {
  data: VerdictData;
  animate?: boolean;
  /** The colour card or the black one (CardFinish.tsx). Same facts on both. */
  finish?: Finish;
  cardRef?: React.Ref<CardHandle>;
  /**
   * Fire the confirmation tone when the verdict lands.
   *
   * Defaults to false, and that default is load-bearing. This same component
   * renders shared scan pages, which animate on load with no user gesture
   * behind them. Only a card that came back from a scan the person actually
   * started passes true.
   */
  sound?: boolean;
  /** Say under the card what it rests on. The results page says it lower down. */
  note?: boolean;
}

const PAGE = "#050409";
/** How many card widths wide the picture on the screen is, and how far above the card's middle it looks. */
const ZOOM = 1.15, RISE = 0.022;
/** The reading ends here, and the verdict lands. Milliseconds. */
const LANDS = 820;

function fontsOf(el: HTMLElement) {
  const s = getComputedStyle(el);
  return { display: s.getPropertyValue("--font-display").trim() || "sans-serif", text: s.getPropertyValue("--font-sans").trim() || "sans-serif" };
}

export default function VerdictCard({ data, animate = true, finish = "color", cardRef, sound = false, note = false }: Props) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const slab = useRef<Slab | null>(null), flat = useRef(false), face = useRef<Face | null>(null);
  const arrived = useRef(false), wake = useRef<() => void>(() => {}), flip = useRef<{ at: number; swap: () => void; done: boolean } | null>(null);
  const [flash, setFlash] = useState(false);
  const facts = useMemo(() => cardFacts(data, finish), [data, finish]);
  const key = JSON.stringify(facts) + (data.productImageUrl ?? "");
  const turns = data.mode === "VERDICT" && data.verdict === "HIGH_MARKUP";
  const ruler = data.mode === "VERDICT" ? data.retailPrice : 0;

  const draw = useCallback(async (scale: number) => {
    const [photo, mark] = await Promise.all([data.productImageUrl ? loadPicture(data.productImageUrl).catch(() => null) : null, loadPicture("/logo-120.webp").catch(() => null)]);
    return drawFace(facts, photo, fontsOf(box.current!), mark, ruler, scale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useImperativeHandle(cardRef, () => ({
    picture: async (kind) => {
      if (!box.current) return null;
      try {
        if (kind === "print") return paintFlat(await draw(2.4), 2400, { turn: turns, black: facts.black, paper: "#ffffff" });
        const f = await draw(2), [w, h] = kind === "post" ? [2160, 2700] : [1080, 1920];
        const out = document.createElement("canvas"); out.width = w; out.height = h; const x = out.getContext("2d")!; x.fillStyle = PAGE; x.fillRect(0, 0, w, h);
        const made = document.createElement("canvas"), s = makeSlab(made);
        if (s) { s.face(f, facts.field, facts.black, turns); s.draw(REST, w, h, kind === "post" ? 1.17 : 1.15, 4, RISE); x.drawImage(made, 0, 0); s.free(); }
        else { const c = paintFlat(f, w * 0.86, { turn: turns, black: facts.black }); x.drawImage(c, (w - c.width) / 2, (h - c.height) / 2); }
        return out;
      } catch { return null; }
    },
  }), [draw, facts, turns]);

  // ── The live card: one loop, which stops as soon as nothing moves. ──
  useEffect(() => {
    const el = canvas.current, room = box.current; if (!el || !room) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, s = slab.current = makeSlab(el); flat.current = !s;
    let frame = 0, start = 0, landed = !animate || calm, last = 0, slow = 0, seen = true, alive = true;
    let yaw = REST.yaw, pitch = REST.pitch, toYaw = yaw, toPitch = pitch, held = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const paint = (pose: Pose, still: boolean) => {
      const css = room.clientWidth + 40, dpr = Math.min(window.devicePixelRatio || 1, 3) * (still ? 1 : slow > 6 ? 0.5 : 0.8), w = Math.round(css * dpr);
      s!.draw(pose, w, Math.round(w * 1.25), ZOOM, still ? 4 : slow > 6 ? 1 : 2, RISE);
    };
    const land = () => {
      landed = true; setFlash(true); timers.push(setTimeout(() => setFlash(false), 110));
      if (sound) {
        playVerdictTone(data.mode === "UNRESOLVED" ? "UNVERIFIED" : data.verdict);
        // Felt as well as heard, where the phone allows it: the card landing, then the cut.
        if (data.mode === "VERDICT") navigator.vibrate?.([14, 120, 32]);
      }
    };
    const tick = (now: number) => {
      frame = 0; const f = face.current; if (!alive || !f || !s) return;
      if (last && now - last > 30 && now - last < 400) slow++; last = now;
      const pose: Pose = { ...REST }; let busy = false;
      if (!arrived.current) {
        if (!start) start = now;
        const t = now - start, stop = f.cut || f.photo;
        if (!animate || calm || t > 2100) arrived.current = true;
        else {
          busy = true; const read = ease(60, LANDS - 60, t), u = (t - LANDS) / 1000;
          pose.sweep = Math.max(1, read * stop); pose.lit = ease(LANDS, LANDS + 110, t); pose.heat = t < LANDS ? 1.1 * ease(0, 200, t) * (f.cut ? 0.5 : 0) : mix(2.2, REST.heat, ease(LANDS, LANDS + 1100, t));
          pose.off = u < 0.06 ? 0 : 1 - Math.exp(-9 * (u - 0.06)) * Math.cos(15 * (u - 0.06));
          yaw = mix(0.34, toYaw, ease(0, 1500, t)) ; pitch = mix(0.05, toPitch, ease(0, 1500, t));
          if (t >= LANDS && !landed) land();
        }
      }
      const turn = flip.current;
      if (turn) {
        const t = clamp((now - turn.at) / 620); busy = true;
        if (t > 0.5 && !turn.done) { turn.done = true; turn.swap(); }
        pose.yaw = t < 0.5 ? mix(yaw, 1.5, ease(0, 0.5, t)) : mix(-1.5, yaw, ease(0.5, 1, t)); pose.pitch = pitch;
        if (t >= 1) flip.current = null;
      } else { const k = held ? 0.22 : 0.09; if (arrived.current) { yaw += (toYaw - yaw) * k; pitch += (toPitch - pitch) * k; } pose.yaw = yaw; pose.pitch = pitch; }
      if (Math.abs(toYaw - yaw) + Math.abs(toPitch - pitch) > 0.0015 && arrived.current) busy = true;
      paint(pose, !busy);
      if (busy && seen) frame = requestAnimationFrame(tick); else last = 0;
    };
    const go = wake.current = () => { if (!frame && alive && seen) frame = requestAnimationFrame(tick); };
    // The light moves with a mouse, a finger, and the page itself as it scrolls.
    const lean = (x: number, y: number) => { const r = room.getBoundingClientRect(); toYaw = clamp((x - r.left) / r.width - 0.5, -0.6, 0.6) * 0.62; toPitch = clamp(0.5 - (y - r.top) / r.height, -0.6, 0.6) * 0.34 + 0.1; go(); };
    const rest = () => { held = false; const r = room.getBoundingClientRect(), away = clamp((r.top + r.height / 2) / window.innerHeight - 0.5, -0.9, 0.9); toYaw = REST.yaw - away * 0.16; toPitch = REST.pitch + away * 0.3; go(); };
    const move = (e: PointerEvent) => { if (calm || (e.pointerType !== "mouse" && !held)) return; lean(e.clientX, e.clientY); };
    const down = (e: PointerEvent) => { if (!calm) { held = true; lean(e.clientX, e.clientY); } };
    const scroll = () => { if (!calm && !held) rest(); };
    const size = new ResizeObserver(() => { if (arrived.current) go(); }), sight = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); });
    size.observe(room); sight.observe(room);
    if (s) { room.addEventListener("pointermove", move); room.addEventListener("pointerdown", down); room.addEventListener("pointerup", rest); room.addEventListener("pointercancel", rest); room.addEventListener("pointerleave", rest); window.addEventListener("scroll", scroll, { passive: true }); }
    return () => {
      alive = false; cancelAnimationFrame(frame); timers.forEach(clearTimeout); size.disconnect(); sight.disconnect(); window.removeEventListener("scroll", scroll);
      room.removeEventListener("pointermove", move); room.removeEventListener("pointerdown", down); room.removeEventListener("pointerup", rest); room.removeEventListener("pointercancel", rest); room.removeEventListener("pointerleave", rest);
      s?.free(); slab.current = null;
    };
    // One loop for the life of the card: what it shows is set below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── What the card says: drawn when it arrives, and again when the other card is picked. ──
  useEffect(() => {
    let gone = false;
    draw(window.innerWidth < 600 ? 1.5 : 1.8).then((f) => {
      if (gone) return;
      const s = slab.current;
      if (!s) {
        const el = canvas.current; if (!el) return;
        const c = paintFlat(f, 1000, { turn: turns, black: facts.black }); el.width = 1150; el.height = Math.round(1150 * 1.25); el.getContext("2d")?.drawImage(c, (el.width - c.width) / 2, (el.height - c.height) / 2);
        return;
      }
      const swap = () => { face.current = f; s.face(f, facts.field, facts.black, turns); };
      if (face.current && arrived.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) flip.current = { at: performance.now(), swap, done: false }; else swap();
      wake.current();
    }).catch(() => {});
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draw]);

  return (
    <figure className="verdict-card" style={{ margin: 0 }}>
      {/* One frame of the verdict's colour across the screen. */}
      {flash && <div className="verdict-flash" style={{ position: "fixed", top: 0, right: 0, bottom: 0, left: 0, zIndex: 9998, background: facts.field, pointerEvents: "none", opacity: 0 }} />}
      <div ref={box} className="verdict-box" role="img" aria-label={cardInWords(data)}><canvas ref={canvas} aria-hidden="true" /></div>
      {data.mode !== "UNRESOLVED" && (
        <figcaption>
          <b>{data.productTitle}</b>
          {note && <span>{evidenceNote(data.mode, data.matchConfidence)}</span>}
        </figcaption>
      )}
    </figure>
  );
}
