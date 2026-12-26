"use client";

import { useSyncExternalStore } from "react";
import {
  getSoundServerState,
  getSoundState,
  isSoundEnabled,
  setSoundEnabled,
  subscribeSound,
} from "@/lib/sound";

/**
 * The mute control.
 *
 * In the bar of a wide screen, in the menu on a phone, and always beside the
 * verdict itself, which is the one place the tone plays: nobody has to look
 * for a settings panel to turn it off.
 *
 * Four bars lit is audio armed; one bar struck through is muted. The bars
 * alone read as a phone's signal strength, so the state is also written out:
 * "Sound on" / "Sound off".
 */
export default function SoundToggle() {
  const state = useSyncExternalStore(subscribeSound, getSoundState, getSoundServerState);

  if (state === "unknown" || state === "unsupported") {
    // Reserve the footprint so the nav does not reflow when the real state
    // lands after hydration, and render nothing where Web Audio is absent.
    return <div style={{ width: "76px", height: "44px" }} aria-hidden="true" />;
  }

  const enabled = state === "on";
  const color = enabled ? "var(--accent-bright)" : "var(--text-3)";

  return (
    <button
      onClick={() => setSoundEnabled(!isSoundEnabled())}
      title={enabled ? "Verdict tone on" : "Verdict tone muted"}
      // The accessible name starts with the words on screen, so a voice
      // control user who says "Sound on" reaches it (WCAG 2.5.3).
      aria-label={enabled ? "Sound on: mute the verdict tone" : "Sound off: turn the verdict tone on"}
      aria-pressed={enabled}
      style={{
        background: "transparent",
        border: "none",
        cursor: "pointer",
        padding: "10px 8px",
        margin: "0 -8px",
        display: "flex",
        alignItems: "center",
        gap: "6px",
        minHeight: "44px",
        transition: "opacity 0.18s ease",
        opacity: enabled ? 1 : 0.75,
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5v5h3.6L12.5 19V5L7.6 9.5z" fill={color} />
        {enabled ? <path d="M16.5 9a4.2 4.2 0 0 1 0 6M19.2 6.4a8 8 0 0 1 0 11.2" /> : <path d="M17 9.5l5 5M22 9.5l-5 5" />}
      </svg>
      <span className="sound-word" style={{ fontSize: "13.5px", color: enabled ? "var(--text-2)" : "var(--text-3)", whiteSpace: "nowrap", lineHeight: 1 }}>
        {enabled ? "Sound on" : "Sound off"}
      </span>
    </button>
  );
}
