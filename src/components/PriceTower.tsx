"use client";

import { useEffect, useRef, useState } from "react";
import { EXAMPLE_SCANS } from "@/content/examples";

/**
 * THE PRICE TOWER.
 *
 * A shot from the film, driven by the visitor's thumb: scrolling lowers the
 * line through $59.99, the part of the price that was never the product
 * breaks away, and what is left is $34.00. The words are the page's, so they
 * stay sharp and can be read by anything that reads pages.
 *
 * 56 stills (film/tower.py), wide or tall, fetched only as the section comes
 * near. Until one arrives the nearest one stands in. With a data saver on,
 * every fourth is enough. Reduced motion gets the last still and the result.
 */
const FRAMES = 56;
const src = (tall: boolean, i: number) => `/film/tower-v2/${tall ? "t" : "w"}${String(i).padStart(2, "0")}.webp`;
const BEATS = [0.4, 0.66];
const money = (n: number) => `$${n.toFixed(2)}`;

export default function PriceTower() {
  const ex = EXAMPLE_SCANS[0];
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [beat, setBeat] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!root || !canvas || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver === "undefined") return;

    const tall = window.matchMedia("(max-width: 899px)").matches;
    [canvas.width, canvas.height] = tall ? [540, 724] : [1920, 804];
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const frames: (HTMLImageElement | undefined)[] = new Array(FRAMES);
    let raf = 0, at = 0, drawn = -1, near = false, fetched = false;

    const progress = () => {
      const box = root.getBoundingClientRect();
      return Math.max(0, Math.min(1, -box.top / Math.max(1, box.height - window.innerHeight)));
    };
    const draw = () => {
      const want = Math.round(at * (FRAMES - 1));
      let best = -1;
      for (let d = 0; d < FRAMES && best < 0; d++) {
        if (frames[want - d]) best = want - d; else if (frames[want + d]) best = want + d;
      }
      if (best < 0 || best === drawn) return;
      drawn = best;
      ctx.drawImage(frames[best]!, 0, 0, canvas.width, canvas.height);
      canvas.dataset.ready = "";
    };
    // The picture follows the thumb with a little weight, then rests.
    const tick = () => {
      const to = progress();
      at += (to - at) * 0.22;
      if (Math.abs(to - at) < 0.0015) at = to;
      draw();
      root.toggleAttribute("data-on", Math.abs(root.getBoundingClientRect().top + root.offsetHeight / 2 - window.innerHeight / 2) < root.offsetHeight / 2);
      setBeat(at < BEATS[0] ? 0 : at < BEATS[1] ? 1 : 2);
      raf = near && at !== to ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => { if (near && !raf) raf = requestAnimationFrame(tick); };

    const fetchFrames = () => {
      if (fetched) return;
      fetched = true;
      const order = [...Array(FRAMES).keys()].filter(i => !saveData || i % 4 === 0 || i === FRAMES - 1)
        .sort((a, b) => (a % 8 ? 1 : 0) - (b % 8 ? 1 : 0) || a - b);
      for (const i of order) {
        const img = new Image();
        img.src = src(tall, i);
        img.decode().then(() => { frames[i] = img; drawn = -1; draw(); }).catch(() => { /* the nearest one stands in */ });
      }
    };
    const obs = new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      if (near) { fetchFrames(); at = progress(); wake(); }
    }, { rootMargin: "900px 0px" });
    obs.observe(root);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    return () => {
      obs.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
    };
  }, []);

  return (
    <section ref={rootRef} className="tower" data-beat={beat} aria-label="What a price is made of">
      <div className="tower-stage">
        <div className="tower-picture" aria-hidden="true">
          <picture>
            <source media="(max-width: 899px)" srcSet={src(true, FRAMES - 1)} />
            <img className="tower-still" src={src(false, FRAMES - 1)} alt="" loading="lazy" decoding="async" />
          </picture>
          <canvas ref={canvasRef} />
        </div>
        <div className="tower-words">
          <h2 className="tower-beat" data-n="0">This is the price they show you.</h2>
          <p className="tower-beat" data-n="1">Take away the story.</p>
          <div className="tower-beat" data-n="2">
            <p>What is left is what another shop asks for the same one.</p>
            <p className="tower-rest">The other <span className="tnum">{money(ex.savings)}</span> was the story.</p>
            <p className="tower-note">{ex.scanned
              ? `Real scan, ${ex.scanned}: ${ex.label.toLowerCase()}, two shops, before shipping.`
              : `Example: ${ex.label.toLowerCase()}, from two listings we checked.`}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
