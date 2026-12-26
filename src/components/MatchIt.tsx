"use client";

import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/track";
import Argue from "@/components/Argue";
import { tellOutcome, writeFor, type Exchange } from "@/lib/counter-client";
import { counters, matchRequest, type CounterFacts, type MatchProof } from "@/lib/match-request";

/**
 * MAKE THEM MATCH IT.
 *
 * A verdict tells someone the price is unfair and then leaves them standing in
 * the shop with it. This turns the result into something to do: the proof,
 * full screen, black on white, with one question on it. Across a counter the
 * phone faces the wrong person, so one tap turns the page round and the seller
 * reads it the right way up. For a shop that is only a website, it writes the
 * message instead.
 *
 * It is addressed to the seller, so it accuses nobody: the same thing, the
 * price, the shop, the time it was checked, and the question. It only exists
 * for an exact match at an ordinary shop (match-request.ts).
 */
export default function MatchIt({ proof, facts, scanId, onClose }: { proof: MatchProof; facts: CounterFacts; scanId?: string | null; onClose: () => void }) {
  const shell = useRef<HTMLDivElement>(null);
  const [turned, setTurned] = useState(false);
  const [view, setView] = useState<"proof" | "write" | "argue">("proof");
  const writing = view === "write";
  const [message, setMessage] = useState(() => matchRequest(proof));
  const [talk, setTalk] = useState<Exchange[]>([]);
  const [writes, setWrites] = useState<string[]>([]);
  const [writingNow, setWritingNow] = useState(false);
  const [copied, setCopied] = useState(false);
  const [won, setWon] = useState<boolean | null>(null);

  useEffect(() => {
    track("match_opened");
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    shell.current?.focus();
    // A phone that dims while the seller is reading has lost the argument.
    let lock: WakeLockSentinel | undefined, gone = false;
    navigator.wakeLock?.request("screen").then((l) => { if (gone) void l.release(); else lock = l; }).catch(() => {});
    return () => { gone = true; void lock?.release().catch(() => {}); document.body.style.overflow = overflow; before?.focus?.(); };
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { onClose(); return; }
    if (e.key !== "Tab" || !shell.current) return;
    const stops = [...shell.current.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], textarea, input")];
    const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
    if (document.activeElement === edge || document.activeElement === shell.current) {
      e.preventDefault();
      (e.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
    }
  };

  const send = async () => {
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) { await navigator.share({ text: message }); return; }
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch { /* dismissed, or no clipboard: the text is there to select */ }
  };
  // Written for this product and this shop. The plain version is on the page
  // already, so nobody waits for it, and what a person typed is never replaced.
  const write = async () => {
    if (!scanId || writingNow) return;
    setWritingNow(true);
    const before = message;
    const text = await writeFor(scanId, "message", [...writes, before]);
    setWritingNow(false);
    if (!text) return;
    setWrites((w) => [...w, text]);
    setMessage((now) => (now === before ? text : now));
    setCopied(false);
  };
  const answer = (yes: boolean) => { setWon(yes); setView("proof"); setTurned(false); if (yes) track("match_won"); if (scanId && talk.length) tellOutcome(scanId, yes); };

  return (
    <div className="match" ref={shell} role="dialog" aria-modal="true" aria-label="Ask them to match it" tabIndex={-1} onKeyDown={onKey}>
      <div className="match-face" data-turned={turned || undefined}>
        {writing ? (
          <>
            <label htmlFor="match-text" className="match-same">Send them this.</label>
            <textarea id="match-text" value={message} onChange={(e) => { setMessage(e.target.value); setCopied(false); }} rows={10} />
            <div className="match-pair">
              <button type="button" className="match-send" onClick={send}>{copied ? "Copied" : "Send it"}</button>
              {scanId && <button type="button" className="match-again" onClick={() => void write()} disabled={writingNow}>{writingNow ? "Writing" : "Say it differently"}</button>}
            </div>
          </>
        ) : view === "argue" ? (
          <Argue scanId={scanId} ready={counters(proof, facts)} talk={talk} setTalk={setTalk} />
        ) : (
          <>
            <div className="match-top">
              {/* The matched listing's own picture, already proxied. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {proof.image && <img src={proof.image} alt="" />}
              <div>
                <p className="match-same">{facts.samePhoto?.length ? "Same thing. Same photo." : "Same thing."}</p>
                <p className="match-title">{proof.title}</p>
              </div>
            </div>
            <p className="match-price tnum" data-long={proof.found.length > 7 || undefined}>{proof.found}</p>
            <p className="match-where">at <b>{proof.shop}</b>, {proof.delivery}</p>
            <p className="match-ask">You ask <b className="tnum">{proof.asking}</b>.<br />Can you match it?</p>
            <p className="match-when">Checked {proof.checked} by bustedlab.com</p>
          </>
        )}
      </div>

      <div className="match-tools">
        {won === null ? (
          <>
            {view === "proof" && <button type="button" className="match-turn" onClick={() => setTurned((t) => !t)}>{turned ? "Turn it back" : "Turn it to them"}</button>}
            {(["argue", "write"] as const).map((v) => (
              <button key={v} type="button" onClick={() => { setTurned(false); setView(view === v ? "proof" : v); if (v === "write" && view !== v && !writes.length) void write(); }}>{view === v ? "The proof" : v === "argue" ? "If they argue" : "Write to them"}</button>
            ))}
            {proof.link && <a href={proof.link} target="_blank" rel="noopener noreferrer">Listing</a>}
          </>
        ) : (
          <p role="status">{won ? `${proof.saved} back in your pocket.` : "Then you know where to buy it."}</p>
        )}
      </div>
      <div className="match-end">
        {won === null && <span>Did they match it? <button type="button" onClick={() => answer(true)}>Yes</button> <button type="button" onClick={() => answer(false)}>No</button></span>}
        <button type="button" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
