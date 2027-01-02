"use client";

import { useCallback, useEffect, useState } from "react";
import YourFilm from "@/components/YourFilm";
import type { Hook, HookResult, Post, Room } from "@/lib/campaign";
import { formatOriginalPrice } from "@/lib/verdict-copy";
import type { HuntReport } from "@/lib/hunt";

/**
 * THE STUDIO. One screen to run the posting from, on a phone: a catch becomes
 * a post, the film is made here, the words are copied, and a day later the
 * views are typed in, which is what the next opening is chosen from.
 */
interface Catch { scanId: string; title: string; image: string; asking: number; found: number; markup: number; verdict: string; exact: boolean; hunted: boolean; original: { amount: number; currency: string } | null }
interface ShownPost extends Post { of: Catch; page: string; text: Record<Room, string>; counts?: Record<string, number> }
interface Desk { posts: ShownPost[]; ready: Catch[]; hooks: (HookResult & { why: string })[]; hunt: { today: number; limit: number } }

const PLACES: [Room, string][] = [["tiktok", "TikTok"], ["instagram", "Instagram"], ["youtube", "YouTube"], ["x", "X"]];
const HOOK_NAMES: Record<Hook, string> = { guess: "Guess the price", ask: "What they want", would: "Would you pay", twins: "Same product, two prices", gap: "The difference first", before: "Before you buy" };

/** Prices in the money the shop asks in, at the rate the scan used. */
function pricesOf(c: Catch) {
  const rate = c.original ? c.original.amount / c.asking : 1, currency = c.original?.currency ?? "USD";
  const write = (usd: number) => formatOriginalPrice({ amount: usd * rate, currency });
  return { write, asking: write(c.asking), found: write(c.found), gap: write(c.asking - c.found) };
}

async function call(body: unknown): Promise<{ ok: boolean; data: Record<string, unknown> & { error?: string } }> {
  try {
    const res = await fetch("/api/studio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { ok: res.ok, data: await res.json() };
  } catch {
    return { ok: false, data: { error: "No answer. Check the connection and try again." } };
  }
}

const HUNT_SAYS: Record<HuntReport["end"], string> = {
  off: "Hunting is switched off. Set HUNTS_PER_DAY in Vercel to start it.",
  day_done: "Today's hunts are used.",
  waiting: "Today's model budget is used. Hunting starts again tomorrow.",
  no_shops: "No new shop pages for that one. It cost no scan.",
  no_gap: "Nobody was asking far above the going price. It cost no scan.",
  no_verdict: "Scanned one, and no match was sure enough to post.",
  fair: "Scanned one. The price was fair.",
  caught: "Caught one. Its post is at the top.",
};

export default function Studio() {
  const [desk, setDesk] = useState<Desk | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");
  const [link, setLink] = useState("");
  const [film, setFilm] = useState<ShownPost | null>(null);

  const load = useCallback(() => fetch("/api/studio").then(r => (r.ok ? r.json() : Promise.reject())).then((d: Desk) => setDesk(d)).catch(() => setNote("The studio could not be loaded. Reload the page.")), []);
  useEffect(() => { void load(); }, [load]);

  const put = (post: ShownPost) => setDesk(d => d && { ...d, posts: d.posts.some(p => p.id === post.id) ? d.posts.map(p => (p.id === post.id ? { ...p, ...post } : p)) : [post, ...d.posts], ready: d.ready.filter(r => r.scanId !== post.scanId) });
  const act = async (name: string, body: unknown) => {
    setBusy(name); setNote("");
    const { ok, data } = await call(body);
    if (ok && data.post) put(data.post as ShownPost);
    if (!ok) setNote(data.error || "That did not work. Try again.");
    setBusy("");
    return { ok, data };
  };
  const hunt = async () => {
    const { ok, data } = await act("hunt", { op: "hunt" });
    if (!ok) return;
    const r = data as unknown as HuntReport;
    setNote(`${r.kind ? `Looked for: ${r.kind}. ` : ""}${HUNT_SAYS[r.end]}`);
    setDesk(d => d && { ...d, hunt: { today: r.today, limit: r.limit } });
  };

  if (!desk) return <p className="stu-wait" role="status">{note || "Opening the studio"}</p>;
  const known = desk.hooks.filter(h => h.lift !== null).sort((a, b) => b.lift! - a.lift!), top = Math.max(1, ...known.map(h => h.lift!));

  return (
    <>
      <section className="stu-head">
        <h1>{desk.posts.some(p => !Object.keys(p.out).length) ? "Ready to post" : "Nothing waiting"}</h1>
        <div className="stu-hunt">
          <button type="button" className="btn-primary" disabled={!!busy || !desk.hunt.limit || desk.hunt.today >= desk.hunt.limit} onClick={hunt}>{busy === "hunt" ? "Hunting" : "Hunt one now"}</button>
          <span>{desk.hunt.limit ? `${desk.hunt.today} of ${desk.hunt.limit} hunts today` : "Hunting is off"}</span>
        </div>
        <p className="stu-note" role="status">{busy === "hunt" ? "Looking through shops, then scanning one. Up to two minutes." : note}</p>
      </section>

      <ol className="stu-posts">
        {desk.posts.map(p => <PostCard key={p.id} post={p} busy={!!busy} onFilm={() => setFilm(p)} act={act} />)}
      </ol>

      <section className="stu-sec">
        <h2>Make a post from a scan</h2>
        <form className="stu-link" onSubmit={e => { e.preventDefault(); if (link.trim()) void act("link", { op: "post", scan: link }).then(({ ok }) => ok && setLink("")); }}>
          <input className="field" value={link} onChange={e => setLink(e.target.value)} placeholder="Link to a scan" aria-label="Link to a scan" inputMode="url" />
          <button className="btn-primary" disabled={!!busy || !link.trim()}>{busy === "link" ? "Writing" : "Make it"}</button>
        </form>
        {desk.ready.length > 0 && (
          <ul className="stu-ready">
            {desk.ready.map(r => {
              const m = pricesOf(r);
              return (
                <li key={r.scanId}>
                  <span className="stu-thumb" style={{ backgroundImage: `url("${r.image}")` }} />
                  <span className="stu-what"><b>{r.title}</b>{m.asking} here, {m.found} elsewhere</span>
                  <button type="button" className="btn-ghost" disabled={!!busy} onClick={() => void act(r.scanId, { op: "post", scan: r.scanId })}>{busy === r.scanId ? "Writing" : "Make it"}</button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="stu-sec">
        <h2>What makes people stay</h2>
        {known.length ? (
          <dl className="stu-hooks">
            {known.map(h => (
              <div key={h.hook}>
                <dt>{HOOK_NAMES[h.hook]}<small>{h.why}</small></dt>
                <dd><span style={{ width: `${Math.max(2, (h.lift! / top) * 60)}%` }} /><b>{h.lift}x</b><small>{h.posts} {h.posts === 1 ? "result" : "results"}</small></dd>
              </div>
            ))}
          </dl>
        ) : <p className="stu-text">Type in the views of two posts on the same app and this fills itself in. 1x is that account&apos;s usual. The next openings are then chosen from it.</p>}
      </section>

      {film && (() => {
        const m = pricesOf(film.of);
        return <YourFilm onClose={() => setFilm(null)} facts={{
          image: film.of.image, asking: film.of.asking, found: film.of.found, askingText: m.asking, foundText: m.found, write: m.write,
          markup: film.of.markup, verdict: film.of.verdict === "HIGH_MARKUP" ? "HIGH_MARKUP" : "OVERPRICED", exact: film.of.exact, opening: film.opening,
        }} />;
      })()}
    </>
  );
}

function PostCard({ post, busy, onFilm, act }: { post: ShownPost; busy: boolean; onFilm: () => void; act: (name: string, body: unknown) => Promise<{ ok: boolean }> }) {
  const [room, setRoom] = useState<Room>("tiktok");
  const [copied, setCopied] = useState("");
  const [views, setViews] = useState("");
  const m = pricesOf(post.of), sent = Object.keys(post.out).length > 0, visits = (post.counts?.landing_viewed ?? 0) + (post.counts?.shared_viewed ?? 0);
  const copy = async (what: string, text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(what); setTimeout(() => setCopied(""), 1800); } catch { setCopied("no"); }
  };
  return (
    <li className="stu-post">
      <button type="button" className="stu-pic" style={{ backgroundImage: `url("${post.of.image}")` }} onClick={onFilm} aria-label={`Make the film for ${post.of.title}`}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
      </button>
      <div className="stu-body">
        <h2>{post.opening}</h2>
        <p className="stu-text"><a href={post.page} target="_blank" rel="noreferrer">{post.of.title}</a>{m.asking} asked, {m.found} elsewhere, {post.of.markup}% markup</p>
        <div className="stu-tabs" role="tablist" aria-label="Where it goes">
          {PLACES.map(([id, name]) => <button key={id} type="button" role="tab" aria-selected={room === id} onClick={() => { setRoom(id); setViews(""); }}>{name}{post.out[id] ? <i aria-label="posted">{"\u2713"}</i> : null}</button>)}
        </div>
        <p className="stu-words">{post.text[room]}</p>
        <div className="stu-do">
          <button type="button" className="btn-primary" onClick={onFilm}>Make the film</button>
          <button type="button" className="btn-ghost" onClick={() => void copy("words", post.text[room])}>{copied === "words" ? "Copied" : "Copy the words"}</button>
          <button type="button" className="btn-ghost" onClick={() => void copy("reply", post.reply)}>{copied === "reply" ? "Copied" : "Copy first comment"}</button>
        </div>
        {copied === "no" && <p className="stu-text">This browser did not allow copying. Press and hold the words instead.</p>}
        <div className="stu-after">
          {post.out[room] ? (
            <form onSubmit={e => { e.preventDefault(); const n = Number(views.replace(/[^\d]/g, "")); if (views.trim()) void act(post.id, { op: "out", id: post.id, room, views: n }).then(({ ok }) => ok && setViews("")); }}>
              <label>{typeof post.views[room] === "number" ? `${post.views[room]!.toLocaleString("en-US")} views` : "Views so far"}<input className="field" inputMode="numeric" value={views} onChange={e => setViews(e.target.value)} placeholder="0" /></label>
              <button className="link-btn" disabled={busy || !views.trim()}>Save</button>
            </form>
          ) : <button type="button" className="link-btn" disabled={busy} onClick={() => void act(post.id, { op: "out", id: post.id, room })}>I posted it</button>}
          {!sent && <button type="button" className="link-btn" disabled={busy} onClick={() => void act(post.id, { op: "rewrite", id: post.id })}>Say it another way</button>}
          {visits > 0 && <span>{visits} {visits === 1 ? "visit" : "visits"}, {post.counts?.result_shown ?? 0} scans, {post.counts?.checkout_clicked ?? 0} to checkout</span>}
        </div>
      </div>
    </li>
  );
}

export function StudioDoor() {
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const enter = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    const res = await fetch("/api/studio/enter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) }).catch(() => null);
    if (res?.ok) { window.location.reload(); return; }
    setError((await res?.json().catch(() => null))?.error || "No answer. Try again.");
    setBusy(false);
  };
  return (
    <form className="stu-door" onSubmit={enter}>
      <h1>Studio</h1>
      <label htmlFor="studio-token">The operator token, once on each device</label>
      <input id="studio-token" className="field" type="password" autoComplete="current-password" value={token} onChange={e => setToken(e.target.value)} />
      <button className="btn-primary" disabled={busy || !token.trim()}>{busy ? "Checking" : "Open it"}</button>
      <p role="alert">{error}</p>
    </form>
  );
}
