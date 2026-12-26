"use client";

import type { VerdictData } from "@/components/VerdictCard";
import { VERDICT_CONFIG } from "@/lib/verdict-card";

/**
 * Which of the two cards to keep.
 *
 * The colour card is made for a feed: the verdict is the whole surface. The
 * black card is the quiet one, with the verdict in its lettering and a
 * holographic edge. Every fact on them is the same, so the choice is only
 * about taste, and a card someone picked is a card they keep.
 *
 * The last choice is remembered on this device and used for the next verdict.
 */
export type Finish = "color" | "black";
const KEY = "bl-card-finish";

export function savedFinish(): Finish {
  try {
    return localStorage.getItem(KEY) === "black" ? "black" : "color";
  } catch {
    return "color";
  }
}

export default function CardFinish({ data, finish, onPick }: { data: VerdictData; finish: Finish; onPick: (finish: Finish) => void }) {
  const cfg = VERDICT_CONFIG[data.mode === "VERDICT" ? data.verdict : "UNVERIFIED"];
  const pick = (next: Finish) => {
    try { localStorage.setItem(KEY, next); } catch { /* private window: the choice lasts for this page */ }
    onPick(next);
  };
  const option = (id: Finish, name: string, field: string, letters: string) => {
    const on = finish === id;
    return (
      <button
        type="button" role="radio" aria-checked={on} onClick={() => pick(id)}
        style={{
          flex: 1, display: "flex", alignItems: "center", gap: "12px", padding: "10px 12px", borderRadius: "14px", cursor: "pointer", textAlign: "left",
          background: on ? "rgba(255,255,255,0.1)" : "transparent", border: `1.5px solid ${on ? "#ffffff" : "rgba(255,255,255,0.16)"}`,
          color: "#ffffff", fontFamily: "var(--font-sans), sans-serif", fontSize: "14px", fontWeight: 600,
        }}
      >
        <span aria-hidden="true" style={{ position: "relative", width: "28px", height: "38px", flexShrink: 0 }}>
          <span style={{ position: "absolute", left: "2px", right: "-2px", top: 0, height: "9px", borderRadius: "4px 4px 0 0", background: cfg.field, transform: "rotate(-3deg)" }} />
          <span style={{ position: "absolute", left: 0, right: 0, top: "12px", bottom: 0, borderRadius: "0 0 4px 4px", background: field, border: id === "black" ? "1px solid rgba(255,255,255,0.4)" : "none" }} />
          <span style={{ position: "absolute", left: "5px", right: "5px", top: "22px", height: "5px", background: letters }} />
        </span>
        {name}
      </button>
    );
  };
  return (
    <div role="radiogroup" aria-label="Choose the card you keep" style={{ display: "flex", gap: "8px", margin: "4px 0 10px", position: "relative", zIndex: 1 }}>
      {option("color", "Color card", cfg.field, cfg.ink)}
      {option("black", "Black card", "#0b0a10", cfg.field)}
    </div>
  );
}
