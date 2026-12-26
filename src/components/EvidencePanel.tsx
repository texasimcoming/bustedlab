"use client";

import { useState } from "react";
import type { ScanEvidence } from "@/lib/live-events";

/**
 * How the answer was reached: what was searched, what was compared, what was
 * ruled out and why. The numbers are the engine's own record of this scan
 * (evidenceOf in src/lib/live-events.ts). A verdict people can check is one
 * they can repeat to someone else.
 */
export default function EvidencePanel({ evidence, matched }: { evidence: ScanEvidence; matched: boolean }) {
  const [broken, setBroken] = useState<string[]>([]);
  const rejected = evidence.rejected.filter(r => !broken.includes(r.id));
  return (
    <section className="ev" aria-label="How we know">
      <p className="label">How we know</p>
      <dl className="ev-facts">
        <div><dd className="tnum">{evidence.listings}</dd><dt>listings found</dt></div>
        <div><dd className="tnum">{evidence.compared}</dd><dt>pictures compared</dt></div>
        <div><dd className="tnum">{evidence.ruledOut}</dd><dt>ruled out</dt></div>
        <div><dd className="tnum">{evidence.seconds}s</dd><dt>start to finish</dt></div>
      </dl>
      {matched && evidence.tie && (
        <p className="ev-tie"><i aria-hidden="true" />What ties this listing to your scan: <b>{evidence.tie.toLowerCase()}</b></p>
      )}
      {rejected.length > 0 && (
        <>
          <p className="ev-head">Looked right. Was not.</p>
          <ul className="ev-out">
            {rejected.map(r => (
              <li key={r.id}>
                {/* A signed path on this site, already sized for a thumbnail. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.img} alt="" width={72} height={72} loading="lazy" onError={() => setBroken(b => [...b, r.id])} />
                <span>{r.why}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
