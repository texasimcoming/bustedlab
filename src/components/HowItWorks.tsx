"use client";

import { useEffect, useRef, useState } from "react";
import { clamp, ease, mix } from "@/lib/gl";
import type { Hall, HallPane, HallStatus } from "@/lib/hall";

/**
 * HOW IT WORKS, DONE TO SOMETHING IN FRONT OF YOU.
 *
 * The thumb runs a scan: the photo is read, the market lights up, eight
 * listings come forward, and seven of them turn out to be something else. It
 * is drawn by the code that draws a real scan (src/lib/hall.ts), so what is
 * promised here is what happens after "Scan a product".
 *
 * The chair, its copy and its lookalikes are our own pictures
 * (film/how_listings.py), and the page says so: no shop is shown.
 *
 * Without WebGL 2, with less motion asked for, or on a data saver, the four
 * steps are four lines of text.
 */
const STEPS: [string, string][] = [
  ["It reads the photo.", "What it is, who makes it, and what they are asking."],
  ["It searches with the picture.", "You never need to know what the thing is called."],
  ["It throws out the lookalikes.", "No arms, another color, only the cushion. Each one is held against yours."],
  ["One is the same thing.", "Now their price has something to answer to."],
];
/** In the order they are found out. The one that is real is never the first you look at. */
const LISTINGS: { id: string; why: string }[] = [
  { id: "sofa", why: "Not the same" }, { id: "arm", why: "Different model" }, { id: "white", why: "Lookalike" }, { id: "cushion", why: "Only a part of it" },
  { id: "tan", why: "Lookalike" }, { id: "nohead", why: "Different model" }, { id: "noarm", why: "Different model" }, { id: "same", why: "Same product" },
];
/** Where each one stands round the photo, in photo widths. */
const SPOTS = [[-1, -0.66], [1, 0.02], [-0.36, 0.86], [1, -0.66], [-1, 0.02], [0.36, 0.86], [-1, 0.7], [1, 0.7]];
const src = (id: string) => `/film/how/${id}.webp`;

export default function HowItWorks() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const tags = useRef<(HTMLSpanElement | null)[]>([]);
  const [step, setStep] = useState(0);
  const [plain, setPlain] = useState(false);

  useEffect(() => {
    const el = root.current, screen = canvas.current;
    if (!el || !screen) return;
    const net = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (net?.saveData || window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setPlain(true));
      return () => cancelAnimationFrame(id);
    }
    let hall: Hall | null = null, gone = false, asked = false, near = false, frame = 0, last = 0, at = -1, seenStep = -1;
    const found = LISTINGS.map(() => ({ x: 0, y: 0, s: 0, o: 0, since: 0, status: "found" as HallStatus }));
    const photo = { x: 0, y: 0, s: 0 };

    const draw = (now: number) => {
      frame = near && !gone && !document.hidden ? requestAnimationFrame(draw) : 0;
      const box = el.getBoundingClientRect(), W = screen.clientWidth, H = screen.clientHeight;
      el.toggleAttribute("data-on", box.top < H * 0.5 && box.bottom > H * 0.5);
      if (!hall || !W || !H) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
      const to = clamp(-box.top / Math.max(1, box.height - H));
      at = at < 0 ? to : mix(at, to, 1 - Math.exp(-dt * 9));
      const now_ = at < 0.2 ? 0 : at < 0.42 ? 1 : at < 0.8 ? 2 : 3;
      if (now_ !== seenStep) { seenStep = now_; setStep(now_); }

      // Beside the words where there is room beside them, above them where there is not.
      const wide = W >= 900 || W > H * 1.3, low = (words.current?.offsetTop || H * 0.6) - 24, top = 40;
      const S = wide ? Math.min(W * 0.2, H * 0.34) : Math.min(W * 0.42, (low - top) / 1.98), reach = wide ? 1.28 : 0.86;
      const cx = wide ? W * (H < 500 ? 0.73 : 0.675) : W * 0.5, cy = wide ? H * (H < 500 ? 0.4 : 0.43) : top + S * 0.89 + (low - top - S * 1.98) / 2, pair = now_ === 3;
      const follow = 1 - Math.exp(-dt * 5.5), snap = photo.s === 0;
      const px = pair ? cx - S * 0.66 : cx, ps = pair ? S * 0.94 : S;
      photo.x = snap ? px : mix(photo.x, px, follow); photo.y = snap ? cy : mix(photo.y, cy, follow); photo.s = snap ? ps : mix(photo.s, ps, follow);

      const judged = (at - 0.47) / 0.3 * LISTINGS.length, panes: HallPane[] = [];
      LISTINGS.forEach((l, i) => {
        const f = found[i], real = l.id === "same", out = now_ >= 1 && at > 0.215 + i * 0.016;
        const status: HallStatus = pair ? (real ? "same" : "no") : judged > i ? (real ? "same" : "no") : judged > i - 1.6 && now_ === 2 ? "comparing" : "found";
        if (status !== f.status) { f.status = status; f.since = now; }
        const age = now - f.since, away = status === "no" && (pair || age > 1100), s = real && pair ? S * 0.94 : S * (wide ? 0.44 : 0.46);
        const x = real && pair ? cx + S * 0.66 : cx + SPOTS[i][0] * S * reach, y = real && pair ? cy : cy + SPOTS[i][1] * S * (wide ? 1.06 : 1);
        if (f.o < 0.02) { f.x = mix(x, cx, 0.35); f.y = y; f.s = s * 0.6; }
        f.x = mix(f.x, x, follow); f.y = mix(f.y, y, follow); f.s = mix(f.s, s, follow); f.o = mix(f.o, out ? 1 : 0, 1 - Math.exp(-dt * 6));
        panes.push({ id: l.id, x: f.x, y: f.y, w: f.s, h: f.s, opacity: f.o, status, age: status === "no" || status === "same" ? Math.max(1, age) : 0, away, slot: i });
        const tag = tags.current[i];
        if (tag) {
          const told = status === "no" ? 1 - ease(900, 1400, age) : status === "same" ? 1 : 0;
          tag.style.opacity = String(told * f.o * ease(0, 160, age)); tag.style.transform = `translate(${f.x}px,${f.y + f.s / 2 + 8}px) translateX(-50%)`;
        }
      });
      hall.frame(now, { hero: { x: photo.x, y: photo.y, w: photo.s, h: photo.s }, panes, horizon: wide ? H * 0.74 : cy + S * 1.0, stage: pair ? 4 : now_, winner: pair ? "same" : "", lost: false });
    };
    const wake = () => { if (near && !frame && !document.hidden) { last = 0; frame = requestAnimationFrame(draw); } };

    const sight = new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      if (!near) return;
      if (!asked) {
        asked = true;
        import("@/lib/hall").then(({ openHall }) => openHall(screen, false)).then((h) => {
          if (gone) { h.stop(); return; }
          hall = h;
          void h.picture("hero", src("want"));
          LISTINGS.forEach((l) => void h.picture(l.id, src(l.id)));
          el.dataset.live = "";
        }).catch(() => { if (!gone) setPlain(true); });
      }
      wake();
    }, { rootMargin: "500px 0px" });
    sight.observe(el);
    document.addEventListener("visibilitychange", wake);
    return () => { gone = true; sight.disconnect(); cancelAnimationFrame(frame); document.removeEventListener("visibilitychange", wake); hall?.stop(); };
  }, []);

  return (
    <section ref={root} className="works" id="how" data-step={step} data-plain={plain ? "" : undefined} aria-labelledby="how-title">
      <div className="works-stage">
        <canvas ref={canvas} aria-hidden="true" />
        {!plain && LISTINGS.map((l, i) => <span key={l.id} ref={(n) => { tags.current[i] = n; }} className="works-tag" data-same={l.id === "same" ? "" : undefined} aria-hidden="true">{l.why}</span>)}
        <div ref={words} className="works-words">
          <h2 id="how-title">How it works</h2>
          <ol>
            {STEPS.map(([head, line], i) => (
              <li key={head} data-now={step === i ? "" : undefined}>
                <h3>{head}</h3>
                <p>{line}</p>
              </li>
            ))}
          </ol>
          <div className="works-bar" aria-hidden="true">{STEPS.map(([head], i) => <i key={head} data-past={i <= step ? "" : undefined} />)}</div>
          <p className="works-note">Shown with our own pictures.</p>
        </div>
      </div>
    </section>
  );
}
