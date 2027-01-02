"use client";

import { useState } from "react";
import { track } from "@/lib/track";
import { writeFor } from "@/lib/counter-client";

/**
 * The comment under the ad, ready to post. One line until it is opened, and the words are read before
 * they are copied: nobody should paste something they have not read.
 */
export default function WarnNext({ comment: first, scanId }: { comment: string; scanId?: string | null }) {
  const [seen, setSeen] = useState([first]);
  const [writing, setWriting] = useState(false);
  const comment = seen[seen.length - 1];
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const copy = async () => {
    track("comment_copied");
    try {
      await navigator.clipboard.writeText(comment);
      setState("copied");
    } catch {
      setState("failed");
    }
  };
  const another = async () => {
    if (!scanId) return;
    setWriting(true);
    const text = await writeFor(scanId, "comment", seen);
    setWriting(false);
    if (text) { setSeen((s) => [...s, text]); setState("idle"); }
  };
  return (
    <details className="warn">
      <summary className="record-link">
        <b>Warn the next buyer.</b>
        <span>One comment, ready to post where you saw it.</span>
      </summary>
      <q>{comment}</q>
      <div className="warn-do">
        <button type="button" className="btn-ghost" onClick={copy}>{state === "copied" ? "Copied" : "Copy comment"}</button>
        {scanId && <button type="button" className="warn-again" onClick={another} disabled={writing}>{writing ? "Writing" : "Another one"}</button>}
      </div>
      <span role="status">{state === "copied" ? "Now paste it where you saw this." : state === "failed" ? "Hold the text above to copy it." : ""}</span>
    </details>
  );
}
