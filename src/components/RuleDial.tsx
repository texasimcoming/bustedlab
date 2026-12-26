"use client";

import { useEffect, useRef, useState } from "react";
import { calculateVerdict, CLASSIFICATION_RULES, type Verdict } from "@/lib/verdict";

/**
 * THE RULES, IN YOUR HAND.
 *
 * The published thresholds, with the price under the visitor's thumb. The
 * verdict comes from calculateVerdict, the function that scores a scan, and
 * the colours of the track are found by asking it about every dollar. So the
 * page cannot show a rule the engine does not apply.
 *
 * It moves once by itself when it arrives, to say that it can be moved, and
 * lets go the moment it is touched.
 */
const SOURCE = 20;
const LOW = 20;
const HIGH = 70;
const START = 24;
const REST = 52;

const NAME: Record<Verdict, string> = { FAIR: "FAIR PRICE", OVERPRICED: "OVERPRICED", HIGH_MARKUP: "BUSTED" };
const TONE: Record<string, string> = {
  red: "var(--red)", yellow: "var(--yellow)", green: "var(--green)", muted: "var(--text-3)",
};
const toneOf = (label: string) => TONE[CLASSIFICATION_RULES.find(r => r.label === label)?.tone ?? "muted"];

/** The first price at which each verdict begins, as a share of the track. */
const edges = (() => {
  const found: { name: string; at: number }[] = [];
  for (let p = LOW; p <= HIGH; p += 0.5) {
    const name = NAME[calculateVerdict(p, SOURCE).verdict];
    if (found.at(-1)?.name !== name) found.push({ name, at: ((p - LOW) / (HIGH - LOW)) * 100 });
  }
  return found;
})();
const TRACK = `linear-gradient(90deg,${edges.map((e, i) => `${toneOf(e.name)} ${e.at}% ${edges[i + 1]?.at ?? 100}%`).join(",")})`;

export default function RuleDial() {
  const [ask, setAsk] = useState(START);
  const rootRef = useRef<HTMLDivElement>(null);
  const touched = useRef(false);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const obs = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      if (still || touched.current) return;
      const t0 = performance.now() + 500;
      const step = (now: number) => {
        if (touched.current) return;
        const t = Math.max(0, Math.min(1, (now - t0) / 2600));
        const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
        setAsk(Math.round((START + (REST - START) * eased) * 2) / 2);
        if (t < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.7 });
    obs.observe(el);
    return () => { obs.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  const result = calculateVerdict(ask, SOURCE);
  const name = NAME[result.verdict];
  const take = () => { touched.current = true; };

  return (
    <section id="rules" className="band rulebook reveal" style={{ "--tone": toneOf(name) } as React.CSSProperties}>
      <h2 className="h-big">The rules are public</h2>
      <p className="lede">Drag the price and watch the verdict change. These rules decide every scan, and no shop can pay to move one.</p>

      <div className="dial" ref={rootRef}>
        <p className="dial-say">Say it sells for ${SOURCE} elsewhere.<br />They ask <b className="tnum">${ask.toFixed(2)}</b></p>
        <p className="dial-verdict" aria-hidden="true">{name}</p>
        <input
          type="range" className="dial-range" min={LOW} max={HIGH} step={0.5} value={ask}
          style={{ "--track": TRACK, "--at": `${((ask - LOW) / (HIGH - LOW)) * 100}%` } as React.CSSProperties}
          aria-label="Asking price" aria-valuetext={`$${ask.toFixed(2)} asked, ${name.toLowerCase()}`}
          onPointerDown={take} onKeyDown={take}
          onChange={e => { take(); setAsk(Number(e.target.value)); }}
        />
        <p className="dial-math tnum" aria-hidden="true">
          <span>{result.markup}% more</span><span>${result.savings.toFixed(2)} more</span>
        </p>
      </div>

      <dl className="rules">
        {CLASSIFICATION_RULES.map(c => (
          <div key={c.label} className="rule" data-on={c.label === name || undefined} style={{ "--tone": TONE[c.tone] } as React.CSSProperties}>
            <dt className="rule-label">{c.label}</dt>
            <dd className="rule-text">{c.rule}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
