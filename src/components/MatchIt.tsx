"use client";

import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/track";
import { matchRequest, type MatchProof } from "@/lib/match-request";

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
export default function MatchIt({ proof, onClose }: { proof: MatchProof; onClose: () => void }) {
  const shell = useRef<HTMLDivElement>(null);
  const [turned, setTurned] = useState(false);
  const [writing, setWriting] = useState(false);
  const [message, setMessage] = useState(() => matchRequest(proof));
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
    const stops = [...shell.current.querySelectorAll<HTMLElement>("button, a[href], textarea")];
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
  const answer = (yes: boolean) => { setWon(yes); setWriting(false); setTurned(false); if (yes) track("match_won"); };

  return (
    <div className="match" ref={shell} role="dialog" aria-modal="true" aria-label="Ask them to match it" tabIndex={-1} onKeyDown={onKey}>
      <div className="match-face" data-turned={turned || undefined}>
        {writing ? (
          <>
            <label htmlFor="match-text" className="match-same">Send them this.</label>
            <textarea id="match-text" value={message} onChange={(e) => { setMessage(e.target.value); setCopied(false); }} rows={10} />
            <button type="button" className="match-send" onClick={send}>{copied ? "Copied" : "Send it"}</button>
          </>
        ) : (
          <>
            <div className="match-top">
              {/* The matched listing's own picture, already proxied. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {proof.image && <img src={proof.image} alt="" />}
              <div>
                <p className="match-same">Same thing.</p>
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
            {!writing && <button type="button" className="match-turn" onClick={() => setTurned((t) => !t)}>{turned ? "Turn it back" : "Turn it to them"}</button>}
            <button type="button" onClick={() => { setTurned(false); setWriting((w) => !w); }}>{writing ? "Show it instead" : "Write to them"}</button>
            {proof.link && <a href={proof.link} target="_blank" rel="noopener noreferrer">Open the listing</a>}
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
