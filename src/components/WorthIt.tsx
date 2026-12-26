"use client";

import { useState } from "react";
import { track } from "@/lib/track";

/**
 * "WOULD YOU PAY IT?"
 *
 * The argument under every shared scan. The page states two prices anyone can
 * check and asks for an opinion; what the crowd said is shown only once the
 * visitor has said it too, and then the next tap sends it to the person most
 * likely to disagree. Every number here is a vote somebody cast.
 */
type Side = "worth" | "ripoff";

export default function WorthIt({ id, asking, listed }: { id: string; asking: number; listed: number }) {
  const [mine, setMine] = useState<Side | null>(null);
  const [count, setCount] = useState<{ worth: number; ripoff: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  const vote = async (side: Side) => {
    if (mine) return;
    setMine(side);
    setFailed(false);
    try {
      const res = await fetch("/api/vote", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, side }),
      });
      if (!res.ok) throw new Error();
      setCount(await res.json());
    } catch {
      setMine(null);
      setFailed(true);
    }
  };

  const send = async () => {
    track("share_tapped");
    const url = `${window.location.origin}/scan/${id}?ref=share`;
    const text = `They asked $${asking.toFixed(2)}. It is listed at $${listed.toFixed(2)}. I said ${mine === "worth" ? "worth it" : "rip-off"}. You?`;
    if (navigator.share) {
      await navigator.share({ text, url }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(`${text} ${url}`).then(() => setCopied(true), () => {});
  };

  const total = count ? count.worth + count.ripoff : 0;
  const ripoffShare = total ? Math.round((count!.ripoff / total) * 100) : 0;

  return (
    <section className="card worth" aria-labelledby="worth-q">
      <h2 id="worth-q">
        They asked ${asking.toFixed(2)}. It is listed at ${listed.toFixed(2)}. <span>Would you pay it?</span>
      </h2>
      {!count ? (
        <div className="worth-sides">
          <button type="button" onClick={() => vote("worth")} disabled={!!mine} aria-pressed={mine === "worth"} className="worth-yes">Worth it</button>
          <button type="button" onClick={() => vote("ripoff")} disabled={!!mine} aria-pressed={mine === "ripoff"} className="worth-no">Rip-off</button>
        </div>
      ) : (
        <div role="status">
          <div className="worth-split" aria-hidden="true">
            <i style={{ flexGrow: 100 - ripoffShare }} /><b style={{ flexGrow: ripoffShare }} />
          </div>
          <p className="worth-count">
            <span>{100 - ripoffShare}% worth it</span>
            <span>{total === 1 ? "You are the first to vote" : `${total.toLocaleString("en-US")} votes`}</span>
            <span>{ripoffShare}% rip-off</span>
          </p>
          <button type="button" onClick={send} className="btn-ghost worth-send">
            {copied ? "Link copied" : "Send it to someone who would disagree"}
          </button>
        </div>
      )}
      {failed && <p role="alert" className="worth-failed">That vote did not go through. Try again.</p>}
    </section>
  );
}
