"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { handOver } from "@/lib/handoff";

/** Their own scan, started on the page a friend's card brought them to. */
export default function CheckYours() {
  const router = useRouter();
  const pick = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [link, setLink] = useState("");
  const go = (thing: { url?: string; file?: File }) => { handOver(thing); router.push("/"); };
  return (
    <section className="yours">
      <h2>Now the one you were about to buy.</h2>
      <button type="button" className="btn-primary yours-go" onClick={() => pick.current?.click()}>Scan my photo or screenshot</button>
      <form className="link-row" style={{ marginTop: "12px" }} onSubmit={(e) => { e.preventDefault(); const url = link.trim(); if (url) go({ url }); else field.current?.focus(); }}>
        <input ref={field} type="url" aria-label="Product link" className="field" placeholder="Or paste its link" value={link} onChange={(e) => setLink(e.target.value)} style={{ flex: 1, minWidth: 0, padding: "12px 14px", fontSize: "16px" }} />
        <button type="submit" className="btn-ghost" style={{ borderRadius: "12px", padding: "12px 16px", fontSize: "14px", fontWeight: 600, whiteSpace: "nowrap" }}>Scan link</button>
      </form>
      <p>Two free scans a day, no account.</p>
      <input ref={pick} type="file" accept="image/*" hidden onChange={(e) => { const file = e.target.files?.[0]; if (file) go({ file }); }} />
    </section>
  );
}
