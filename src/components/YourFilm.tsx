"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/lib/track";
import { FILM_SECONDS, FILM_SOUND, buildFilm, recordingType, type FilmFacts, type YourFilm as Film } from "@/lib/your-film";

/**
 * YOUR FILM, on screen.
 *
 * It plays the moment it opens, with sound, because opening it was the tap that
 * asked for it. The first time through is also the recording: the picture and
 * the sound go into a file on the person's own device while they watch, so by
 * the last frame there is something to post. Nothing is uploaded.
 *
 * A device that cannot record still plays it. One that cannot draw it says so.
 */
type Stage = "making" | "playing" | "done" | "failed";
const SIZES = [1080, 720, 540];

export default function YourFilm({ facts, onClose }: { facts: FilmFacts; onClose: () => void }) {
  const shell = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const film = useRef<Film | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const sound = useRef<AudioBuffer | null>(null);
  const run = useRef<{ stop: () => void } | null>(null);
  const given = useRef(facts);
  const [stage, setStage] = useState<Stage>("making");
  const [file, setFile] = useState<File | null>(null);
  const [sent, setSent] = useState(false);

  /** Plays it from the first frame. The first play is recorded, later ones only shown. */
  const play = useCallback((record: boolean) => {
    const f = film.current, a = audio.current;
    if (!f) return;
    run.current?.stop();
    setStage("playing");
    const type = record ? recordingType() : null;
    let recorder: MediaRecorder | null = null, node: AudioBufferSourceNode | null = null, frame = 0, over = false;
    const parts: Blob[] = [];
    f.render(0);
    if (a && sound.current) { node = a.createBufferSource(); node.buffer = sound.current; node.connect(a.destination); }
    if (type) {
      try {
        const stream = f.canvas.captureStream(30);
        if (a && node) { const tape = a.createMediaStreamDestination(); node.connect(tape); tape.stream.getAudioTracks().forEach((t) => stream.addTrack(t)); }
        recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: f.canvas.width >= 1080 ? 14e6 : 8e6, audioBitsPerSecond: 160e3 });
        recorder.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
        recorder.onstop = () => {
          if (!over || !parts.length) return;
          const kind = type.split(";")[0];
          setFile(new File(parts, `bustedlab-film.${kind === "video/mp4" ? "mp4" : "webm"}`, { type: kind }));
        };
        recorder.start();
      } catch { recorder = null; }
    }
    // The sound's own clock runs the picture, so the hit is heard when it is seen.
    const lag = 0.05, began = a && node ? a.currentTime + lag : performance.now() / 1000 + lag;
    const now = () => (a && node ? a.currentTime : performance.now() / 1000) - began;
    node?.start(began);
    const stop = () => { cancelAnimationFrame(frame); try { node?.stop(); } catch { /* already over */ } if (recorder && recorder.state !== "inactive") recorder.stop(); };
    const tick = () => {
      const t = now();
      f.render(Math.max(0, Math.min(t, FILM_SECONDS)));
      if (t >= FILM_SECONDS) { over = true; stop(); setStage("done"); return; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    run.current = { stop };
  }, []);

  useEffect(() => {
    // Ours, for a post, is not a visitor's.
    if (!given.current.opening) track("own_film_opened");
    let gone = false;
    const before = document.activeElement as HTMLElement | null, overflow = document.body.style.overflow, box = holder.current;
    document.body.style.overflow = "hidden";
    shell.current?.focus();
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    const a = Ctx ? new Ctx() : null;
    audio.current = a;
    void a?.resume().catch(() => {});
    const css = getComputedStyle(document.documentElement), face = (name: string) => css.getPropertyValue(name).trim() || "sans-serif";
    const load = async () => {
      const [f, s] = await Promise.all([
        buildFilm(given.current, { display: face("--font-black"), text: face("--font-sans") }, SIZES[0]),
        a ? fetch(FILM_SOUND).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("sound")))).then((b) => a.decodeAudioData(b)).catch(() => null) : null,
      ]);
      if (gone) { f.dispose(); return; }
      // As sharp as this device can draw it without dropping frames.
      let cost = f.measure();
      for (const w of SIZES.slice(1)) { if (cost < 24) break; f.resize(w); cost = f.measure(); }
      if (cost > 90) { f.dispose(); setStage("failed"); return; }
      film.current = f;
      sound.current = s;
      box?.replaceChildren(f.canvas);
      f.canvas.setAttribute("aria-hidden", "true");
      play(true);
    };
    load().catch(() => { if (!gone) setStage("failed"); });
    return () => {
      gone = true;
      run.current?.stop();
      film.current?.dispose();
      film.current = null;
      void a?.close().catch(() => {});
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, [play]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { onClose(); return; }
    if (e.key !== "Tab" || !shell.current) return;
    const stops = [...shell.current.querySelectorAll<HTMLElement>("button:not(:disabled)")];
    const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
    if (document.activeElement === edge || document.activeElement === shell.current) { e.preventDefault(); (e.shiftKey ? stops[stops.length - 1] : stops[0])?.focus(); }
  };

  const give = async () => {
    if (!file) return;
    if (!facts.opening) track("own_film_saved");
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); setSent(true); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
    }
    const url = URL.createObjectURL(file), link = document.createElement("a");
    link.href = url; link.download = file.name; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setSent(true);
  };

  return (
    <div className="own" ref={shell} role="dialog" aria-modal="true" aria-label="Your film" tabIndex={-1} onKeyDown={onKey}>
      <div className="own-screen" data-stage={stage}>
        <div className="own-canvas" ref={holder} />
        {stage === "making" && <span className="film-spin" role="status" aria-label="Making your film" />}
        {stage === "failed" && <p className="own-word">This device cannot draw the film. Your card has the same proof.</p>}
        <button type="button" className="own-close" onClick={onClose} aria-label="Close">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
        </button>
      </div>
      <div className="own-do">
        {stage === "done" && file && <button type="button" className="btn-primary" onClick={give}>{sent ? "Saved" : "Keep the film"}</button>}
        {stage === "done" && <button type="button" className="own-again" onClick={() => play(!file)}>Watch again</button>}
      </div>
      <p className="sr-only" role="status">{stage === "done" ? `${facts.askingText} asked, ${facts.foundText} at another shop, ${facts.markup}% markup.` : ""}</p>
    </div>
  );
}
