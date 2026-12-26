"use client";

import { useState } from "react";
import { track } from "@/lib/track";

/**
 * The comment under the ad, ready to post. The words are on the page before
 * they are copied: nobody should paste something they have not read.
 */
export default function WarnNext({ comment }: { comment: string }) {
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
  return (
    <section className="record-link warn" aria-labelledby="warn-h">
      <b id="warn-h" role="heading" aria-level={2}>Warn the next buyer.</b>
      <q>{comment}</q>
      <button type="button" className="btn-ghost" onClick={copy}>{state === "copied" ? "Copied" : "Copy comment"}</button>
      <span role="status">{state === "copied" ? "Now paste it where you saw this." : state === "failed" ? "Hold the text above to copy it." : ""}</span>
    </section>
  );
}
