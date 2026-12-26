"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { LiveEvent, LiveItem, LiveVerdict } from "@/lib/live-events";
import { startHologram, type Hologram } from "@/lib/hologram";
import { formatAsking } from "@/lib/live-words";

// ════════════════════════════════════════════════════════════════
// THE SCAN, AS IT HAPPENS.
//
// Everything named here is reported by the engine while it works
// (src/lib/live-events.ts): the listings around the photo are the ones the
// image search just returned, a beam means that picture is being compared
// with the photo right now, and the words on a rejected one are the reason
// it was rejected. Nothing on this screen runs on a script. The only thing
// paced is the reveal: answers for six listings arrive together and are laid
// down a tenth of a second apart, so an eye can follow them.
//
// Watching real work raises what its result is worth to people, and the
// effect depends on the work being visible (Buell and Norton, "The labor
// illusion", Management Science 2011). The old screen named the right steps
// but lit them by the clock.
// ════════════════════════════════════════════════════════════════

type Status = "found" | "comparing" | LiveVerdict;
interface Card extends LiveItem { status: Status; why: string; slot: number; retired: boolean }

const STAGES = ["Read", "Search", "Compare", "Price"] as const;
const SLOTS = 12;

interface View {
  cards: Card[];
  what: string;
  asking: string;
  listings: number;
  sites: number;
  /** One entry per listing: the engine may look at the same one again while it settles a price. */
  verdicts: Record<string, LiveVerdict>;
  stage: number;
  title: string;
  detail: string;
  log: { id: string; site: string; verdict: LiveVerdict; why: string }[];
  locked: "" | "exact" | "likely";
  image: string;
}

const START: View = {
  cards: [], what: "", asking: "", listings: 0, sites: 0, verdicts: {}, stage: 0,
  title: "Reading your photo", detail: "What it is, who sells it, what they ask", log: [], locked: "", image: "",
};

const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

/** Puts items on the ring: a listing already there keeps its place, a new one takes a free slot or the least useful one. */
function place(cards: Card[], items: LiveItem[], status: Status): Card[] {
  const next = cards.map(c => {
    const again = items.some(i => i.id === c.id);
    return again ? { ...c, status, retired: false } : c;
  });
  const worth = (c: Card) => (c.status === "same" ? 3 : c.status === "comparing" ? 2 : c.status === "found" ? 1 : 0);
  for (const item of items) {
    if (!item.img || next.some(c => c.id === item.id)) continue;
    const live = next.filter(c => !c.retired);
    let slot = Array.from({ length: SLOTS }, (_, i) => i).find(i => !live.some(c => c.slot === i));
    if (slot === undefined) {
      const out = live.reduce((a, b) => (worth(b) < worth(a) ? b : a), live[0]);
      if (worth(out) >= 2) continue;
      out.retired = true;
      slot = out.slot;
    }
    next.push({ ...item, status, why: "", slot, retired: false });
  }
  return next.slice(-SLOTS * 3);
}

function apply(view: View, event: LiveEvent, isLink: boolean): View {
  switch (event.t) {
    case "page":
    case "read": {
      const asking = formatAsking(event.price, event.currency);
      return {
        ...view, what: event.what || view.what, asking, stage: 1, image: event.t === "page" ? event.img : view.image,
        title: "Searching the web with the picture", detail: isLink ? "The product's own photo, not its name" : "Your photo, not keywords",
      };
    }
    case "found": {
      const more = view.listings > 0;
      return {
        ...view, stage: 2, cards: place(view.cards, event.items, "found"), listings: view.listings + event.listings, sites: view.sites + event.sites,
        title: more ? `${many(event.listings, "more listing")} found` : `${many(event.listings, "listing")} on ${many(event.sites, "site")}`,
        detail: "They look like it. Now to find the ones that are",
      };
    }
    case "compare":
      return {
        ...view, stage: Math.max(2, view.stage), cards: place(view.cards, event.items, "comparing"),
        title: `Comparing ${many(event.items.length, "picture")} with ${isLink ? "it" : "yours"}`, detail: "Logo, printed text, parts, the photo itself",
      };
    case "judged": {
      const by = new Map(event.items.map(i => [i.id, i]));
      const site = new Map(view.cards.map(c => [c.id, c.site]));
      const judged = event.items.filter(i => i.verdict !== "skip");
      const fresh = judged.filter(i => !(i.id in view.verdicts));
      const same = judged.filter(i => i.verdict === "same").length;
      const out = judged.length - same;
      return {
        ...view,
        cards: view.cards.map(c => {
          const j = by.get(c.id);
          return j ? { ...c, status: j.verdict, why: j.why } : c;
        }),
        verdicts: { ...view.verdicts, ...Object.fromEntries(judged.map(i => [i.id, i.verdict])) },
        title: same > 0 ? `${many(same, "match", "matches")} found, ${out} ruled out` : out > 0 ? `${out} ruled out` : "Those pictures would not open",
        detail: same > 0 ? "Now the cheapest one that is really it" : out > 0 ? "Looking alike is not enough" : "Moving on to the next ones",
        log: [...fresh.map(i => ({ id: i.id, site: site.get(i.id) || "", verdict: i.verdict, why: i.why })).filter(l => l.site).sort((a, b) => Number(b.verdict === "same") - Number(a.verdict === "same")), ...view.log].slice(0, 24),
      };
    }
    case "deeper":
      return { ...view, title: "Not convinced yet", detail: "Asking a second image search" };
    case "pricing":
      return { ...view, stage: 3, title: "Product known. Finding its real price", detail: "Every price has to come from the same item" };
    case "locked":
      return { ...view, stage: 4, locked: event.confidence, title: event.confidence === "exact" ? "Exact match locked" : "Visual match locked", detail: "Working out the gap" };
    default:
      return view;
  }
}

export default function ScanningScreen({ preview, events, finished }: { preview: string | null; events: LiveEvent[]; finished: boolean }) {
  const isLink = !preview;
  const view = useMemo(() => events.reduce((v, e) => apply(v, e, isLink), START), [events, isLink]);
  const shown = preview || view.image || null;
  const [elapsed, setElapsed] = useState(0);
  const [holo, setHolo] = useState(false);

  const stage = useRef<HTMLDivElement>(null);
  const beams = useRef<HTMLCanvasElement>(null);
  const cloud = useRef<HTMLCanvasElement>(null);
  const hologram = useRef<Hologram | null>(null);
  const nodes = useRef(new Map<string, HTMLDivElement>());
  const live = useRef({ cards: view.cards, finished, locked: view.locked });
  useEffect(() => { live.current = { cards: view.cards, finished, locked: view.locked }; }, [view.cards, view.locked, finished]);

  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 250);
    return () => clearInterval(timer);
  }, []);

  // The photo is lifted into light once the machine has read it.
  const hasRead = view.stage >= 1;
  useEffect(() => {
    if (!shown || !hasRead || !cloud.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let gone = false;
    const image = new Image();
    image.onload = () => {
      if (gone || !cloud.current) return;
      hologram.current = startHologram(cloud.current, image, () => setHolo(false));
      if (hologram.current) setHolo(true);
    };
    image.src = shown;
    return () => {
      gone = true;
      hologram.current?.stop();
      hologram.current = null;
      setHolo(false);
    };
  }, [shown, hasRead]);
  useEffect(() => { if (view.locked) hologram.current?.lock(); }, [view.locked]);

  // Places every listing on the ring and draws the beams, once a frame.
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const at = new Map<string, { x: number; y: number; s: number; o: number; since: number; status: Status }>();
    let frame = 0, last = performance.now();
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const box = stage.current, canvas = beams.current;
      if (!box || !canvas) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const W = box.clientWidth, H = box.clientHeight, cx = W / 2, cy = H / 2;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(W * ratio)) { canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const rx = Math.min(W / 2 - 43, 300), ry = Math.min(H / 2 - 46, 230);
      // Everything on the ring shrinks together on a small phone.
      const size = Math.min(1, W / 400, H / 430);
      const spin = still ? 0 : now * 0.000045;
      const { cards, finished: over } = live.current;
      const winner = over ? [...cards].reverse().find(c => c.status === "same") : undefined;
      const order = new Map<Status, number>();

      ctx.globalCompositeOperation = "lighter";
      for (const card of cards) {
        const node = nodes.current.get(card.id);
        if (!node) continue;
        const angle = (card.slot / SLOTS) * Math.PI * 2 - Math.PI / 2 + spin;
        let p = at.get(card.id);
        if (!p) {
          p = { x: cx + Math.cos(angle) * rx * 2.1, y: cy + Math.sin(angle) * ry * 1.9, s: 0.3, o: 0, since: now, status: card.status };
          at.set(card.id, p);
        }
        if (p.status !== card.status) { p.status = card.status; p.since = now; }
        const nth = order.get(card.status) || 0;
        order.set(card.status, nth + 1);
        const age = now - p.since - nth * 110;
        const judged = card.status === "no" || card.status === "close";
        const away = card.status === "skip" || (judged && age > 2600);
        let reach = 1, scale = 0.86, opacity = 0.8;
        if (card.status === "comparing") { reach = 0.95; scale = 1; opacity = 1; }
        if (card.status === "same") { reach = 0.93; scale = 1.1; opacity = 1; }
        if (judged && !away) { scale = 0.94; opacity = 1; }
        if (away) { reach = 1.05; scale = 0.62; opacity = 0.3; }
        if (card.retired) { reach = 1.7; scale = 0.3; opacity = 0; }
        let tx = cx + Math.cos(angle) * rx * reach, ty = cy + Math.sin(angle) * ry * reach;
        if (winner) {
          if (card.id === winner.id) { tx = cx + Math.min(92, W * 0.24); ty = cy; scale = 2.05; opacity = 1; }
          else { opacity = 0; }
        }
        node.dataset.show = age > 0 ? card.status : "comparing";
        if (away) node.dataset.away = "1"; else delete node.dataset.away;
        const k = still ? 1 : Math.min(1, dt * (age > 0 ? 5.5 : 1.5));
        p.x += (tx - p.x) * k; p.y += (ty - p.y) * k; p.s += (scale * (winner ? 1 : size) - p.s) * k; p.o += (opacity - p.o) * k;
        node.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0) translate(-50%,-50%) scale(${p.s.toFixed(3)})`;
        node.style.opacity = p.o.toFixed(3);

        const lit = card.status === "comparing" || (card.status === "same") || (judged && age < 700);
        if (!lit || winner) continue;
        const colour = card.status === "same" ? "46,230,176" : judged && age > 0 ? "255,77,94" : "169,147,255";
        const fade = judged && age > 0 ? 1 - age / 700 : 1;
        const dx = p.x - cx, dy = p.y - cy, len = Math.hypot(dx, dy) || 1;
        const from = Math.min(0.62, 74 / len);
        const x0 = cx + dx * from, y0 = cy + dy * from, x1 = cx + dx * (1 - 34 / len), y1 = cy + dy * (1 - 34 / len);
        const line = ctx.createLinearGradient(x0, y0, x1, y1);
        line.addColorStop(0, `rgba(${colour},0)`);
        line.addColorStop(1, `rgba(${colour},${0.75 * fade})`);
        ctx.strokeStyle = line;
        ctx.lineWidth = card.status === "same" ? 2 : 1.1;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        // Light running both ways along the beam while the two are compared.
        if (!still) {
          for (let i = 0; i < 3; i++) {
            const q = (now * 0.0011 + i / 3 + card.slot * 0.13) % 1, t = i % 2 ? 1 - q : q;
            ctx.fillStyle = `rgba(${colour},${Math.sin(q * Math.PI) * fade})`;
            ctx.beginPath(); ctx.arc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 1.8, 0, 7); ctx.fill();
          }
        }
      }
      // The photo and its match, joined.
      const met = winner && at.get(winner.id);
      if (met) {
        const x0 = cx - Math.min(92, W * 0.24) + 72, x1 = met.x - 31 * met.s - 8;
        if (x1 > x0) {
          const glow = ctx.createLinearGradient(x0, 0, x1, 0);
          glow.addColorStop(0, "rgba(169,147,255,0.9)");
          glow.addColorStop(1, "rgba(46,230,176,1)");
          ctx.strokeStyle = glow;
          for (const [width, alpha] of [[9, 0.16], [2.5, 1]]) {
            ctx.globalAlpha = alpha * met.o; ctx.lineWidth = width;
            ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(x1, cy); ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
      }
      // The ring itself, a hairline with the slots ticked on it.
      if (!winner) {
        ctx.strokeStyle = "rgba(169,147,255,0.13)";
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.66, ry * 0.66, 0, 0, 7); ctx.stroke();
        for (let i = 0; i < 72; i++) {
          const a = (i / 72) * Math.PI * 2 - spin * 3, long = i % 6 === 0;
          ctx.strokeStyle = `rgba(201,184,255,${long ? 0.34 : 0.13})`;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * rx * 0.66, cy + Math.sin(a) * ry * 0.66);
          ctx.lineTo(cx + Math.cos(a) * rx * (long ? 0.7 : 0.68), cy + Math.sin(a) * ry * (long ? 0.7 : 0.68));
          ctx.stroke();
        }
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const verdicts = Object.values(view.verdicts);
  const compared = verdicts.length;
  const ruledOut = verdicts.filter(v => v !== "same").length;
  const listings = Math.max(view.listings, view.cards.length, compared);
  const paired = finished && view.cards.some(c => c.status === "same");
  const log = view.log.slice(0, 3);

  return (
    <div className={`ls${view.locked ? " ls-locked" : ""}${paired ? " ls-paired" : ""}`}>
      <div className="ls-top" aria-hidden="true">
        <span className="ls-live"><i />LIVE SCAN</span>
        <span className="tnum">{elapsed}s</span>
      </div>

      <div className="ls-stage" ref={stage} aria-hidden="true">
        <div className="ls-floor" />
        <canvas ref={beams} className="ls-beams" />
        <div className={`ls-core${holo ? " ls-core-holo" : ""}`}>
          {shown ? (
            // A local data: URL, or a signed path on this site.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="" className="ls-photo" />
          ) : <span className="ls-core-wait">Opening the page</span>}
          <canvas ref={cloud} className="ls-cloud" />
          <span className="hi-corner hi-tl" /><span className="hi-corner hi-tr" /><span className="hi-corner hi-bl" /><span className="hi-corner hi-br" />
          {!hasRead && <div className="scan-beam" />}
          {paired && view.asking && <span className="ls-ask tnum">{view.asking}</span>}
        </div>
        {view.cards.map(card => (
          <div
            key={card.id} className="ls-card" data-show="found"
            ref={node => { if (node) nodes.current.set(card.id, node); else nodes.current.delete(card.id); }}
          >
            {/* A signed path on this site. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={card.img} alt="" />
            <b />
            <span>{card.status === "found" || card.status === "comparing" ? card.site : card.status === "same" && !finished ? "Match" : card.why}</span>
          </div>
        ))}
      </div>

      <div className="ls-read">
        <div role="status" aria-live="polite" className="ls-now">
          <h2 key={view.title}>{view.title}</h2>
          <p key={view.detail}>{view.detail}</p>
        </div>

        <ol className="ls-stages" aria-hidden="true">
          {STAGES.map((name, i) => (
            <li key={name} data-state={i < view.stage ? "past" : i === view.stage ? "now" : "next"}><i /><span>{name}</span></li>
          ))}
        </ol>

        {(view.what || listings > 0) && (
          <div className="ls-facts">
            {view.what && (
              <p className="ls-what">
                <span>{view.what}</span>
                {view.asking && <b className="tnum">{view.asking}</b>}
              </p>
            )}
            {listings > 0 && (
              <dl>
                <div><dt>Listings</dt><dd className="tnum">{listings}</dd></div>
                <div><dt>Compared</dt><dd className="tnum">{compared}</dd></div>
                <div><dt>Ruled out</dt><dd className="tnum ls-red">{ruledOut}</dd></div>
              </dl>
            )}
            {log.length > 0 && (
              <ul className="ls-log">
                {log.map(l => (
                  <li key={l.id} data-verdict={l.verdict}><i /><span>{l.site}</span><b>{l.why}</b></li>
                ))}
              </ul>
            )}
          </div>
        )}
        {/* The measured range from the production evaluation runs. */}
        <p className="scan-expect">Usually 10 to 40 seconds. Keep this screen open.</p>
      </div>
    </div>
  );
}
