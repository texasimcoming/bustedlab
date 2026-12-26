"use client";

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { answerFor, type Exchange } from "@/lib/counter-client";
import type { Counter } from "@/lib/match-request";

/**
 * WHAT DID THEY SAY?
 *
 * The person types what the seller just answered, in any language, and gets
 * the one thing to say back, built from what this scan proved and from the
 * whole exchange so far (THE BRAIN, src/lib/brain.ts). The usual excuses are
 * there to tap, for someone with a seller waiting; they go through the same
 * thinking. If no answer comes, the words written in advance are shown.
 */
export default function Argue({ scanId, ready, talk, setTalk }: {
  scanId?: string | null;
  ready: Counter[];
  /** Held by the screen around this one, so a look at the proof does not lose the talk. */
  talk: Exchange[];
  setTalk: Dispatch<SetStateAction<Exchange[]>>;
}) {
  const [said, setSaid] = useState("");
  const [asking, setAsking] = useState("");
  const [stuck, setStuck] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { if (talk.length || asking) end.current?.scrollIntoView({ block: "nearest" }); }, [talk, asking]);

  const send = async (words: string) => {
    const they = words.trim();
    if (!they || asking) return;
    setAsking(they); setSaid(""); setStuck(false);
    const written = ready.find((c) => c.they === they);
    const live = scanId ? await answerFor(scanId, talk, they) : null;
    const next = live ? { they, you: live.say, why: live.why } : written ? { they, you: written.you } : null;
    setAsking("");
    if (next) setTalk((t) => [...t, next]); else { setSaid(they); setStuck(true); }
  };

  const used = new Set(talk.map((t) => t.they));
  const usual = ready.filter((c) => !used.has(c.they));
  return (
    <div className="argue">
      <p className="match-same">What did they say?</p>
      {talk.length > 0 && (
        <ol className="argue-talk" aria-live="polite">
          {talk.map((t, i) => (
            <li key={i} data-last={i === talk.length - 1 || undefined}>
              <p className="argue-they" dir="auto">{t.they}</p>
              <p className="argue-you" dir="auto">{t.you}</p>
              {t.why && i === talk.length - 1 && <p className="argue-why">{t.why}</p>}
            </li>
          ))}
        </ol>
      )}
      {asking && <p className="argue-they argue-wait" role="status" dir="auto">{asking}<span>Finding the weak point</span></p>}
      {stuck && <p className="argue-why" role="status">No answer came back. These hold up with any seller.</p>}
      <form onSubmit={(e) => { e.preventDefault(); void send(said); }}>
        <input value={said} onChange={(e) => setSaid(e.target.value)} maxLength={400} dir="auto" enterKeyHint="send" autoComplete="off"
          aria-label="What the seller said" placeholder={talk.length ? "And now they say" : "In any language"} />
        <button type="submit" disabled={!said.trim() || !!asking}>Answer</button>
      </form>
      <div ref={end} />
      {!asking && (talk.length === 0 || stuck) && usual.length > 0 && (
        <div className="argue-usual" role="group" aria-label="What sellers usually say">
          {usual.map((c) => <button key={c.they} type="button" disabled={!!asking} onClick={() => void send(c.they)}>{c.they.replace(/\.$/, "")}</button>)}
        </div>
      )}
    </div>
  );
}
