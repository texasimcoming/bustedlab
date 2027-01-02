"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { drawFace, paintFlat } from "@/lib/card-face";
import { cardFacts, cardInWords, usd } from "@/lib/card-facts";
import { loadPicture } from "@/lib/gl";
import { forgetCards, keptTotal, myCards, noCards, onCards, type KeptCard } from "@/lib/my-cards";

/** One card on the shelf: the same face, laid flat, drawn when it comes near the screen. */
function Small({ card }: { card: KeptCard }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { data, finish } = card;
  useEffect(() => {
    const el = canvas.current; if (!el) return;
    let gone = false;
    const sight = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      sight.disconnect();
      const s = getComputedStyle(el), fonts = { display: s.getPropertyValue("--font-display").trim() || "sans-serif", text: s.getPropertyValue("--font-sans").trim() || "sans-serif" };
      const [photo, mark] = await Promise.all([data.productImageUrl ? loadPicture(data.productImageUrl).catch(() => null) : null, loadPicture("/logo-120.webp").catch(() => null)]);
      const facts = cardFacts(data, finish), face = await drawFace(facts, photo, fonts, mark, data.mode === "VERDICT" ? data.retailPrice : 0, 0.8).catch(() => null);
      if (gone || !face) return;
      const c = paintFlat(face, 640, { turn: data.verdict === "HIGH_MARKUP" && data.mode === "VERDICT", black: facts.black });
      el.width = c.width; el.height = c.height; el.getContext("2d")?.drawImage(c, 0, 0);
    }, { rootMargin: "300px" });
    sight.observe(el);
    return () => { gone = true; sight.disconnect(); };
  }, [data, finish]);
  const picture = <canvas ref={canvas} width={678} height={870} role="img" aria-label={cardInWords(data)} />;
  return <li>{data.scanId ? <a href={`/scan/${data.scanId}`}>{picture}</a> : picture}</li>;
}

/**
 * The shelf on the front page. It is there only for somebody who has cards, so
 * a first visit is as simple as before.
 */
export default function MyCards() {
  const cards = useSyncExternalStore(onCards, myCards, noCards);
  const [sure, setSure] = useState(false);
  if (!cards.length) return null;
  const total = keptTotal(cards);
  return (
    <section className="mine" aria-labelledby="mine-h">
      <div className="mine-head">
        <h2 id="mine-h">Your cards</h2>
        {total > 0 && <p><b className="tnum">{usd(total)}</b> you now know not to pay.</p>}
      </div>
      <ul>{cards.map((c) => <Small key={c.data.recordedAt} card={c} />)}</ul>
      <p className="mine-note">
        Kept on this device only.{" "}
        <button type="button" className="link-btn" onBlur={() => setSure(false)} onClick={() => (sure ? (forgetCards(), setSure(false)) : setSure(true))}>{sure ? "Yes, forget them all" : "Forget them"}</button>
      </p>
    </section>
  );
}
