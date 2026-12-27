"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FILM, clock } from "@/content/film";
import { track } from "@/lib/track";

/**
 * THE INTRODUCTION FILM, under the hero.
 *
 * Nothing but the cover loads with the page, and that only as it comes near
 * the screen: the film itself is fetched when somebody presses play, in the
 * size their screen can show. It never starts by itself.
 *
 * The page draws the subtitles (see src/content/film.ts). The one place it
 * cannot is an iPhone's own full screen player, which takes over the whole
 * screen, so there the caption track is handed to the player instead.
 *
 * When it ends, the frame offers the thing the film just described.
 */
type FilmState = "idle" | "playing" | "paused" | "ended";
const CONTROLS_MS = 2200;

/** The full screen calls only an iPhone's video element has. */
type PhoneVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

export default function IntroFilm({ onScan }: { onScan: () => void }) {
  const rootRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const counted = useRef({ played: false, finished: false });
  const [state, setState] = useState<FilmState>("idle");
  const [caption, setCaption] = useState("");
  const [time, setTime] = useState(0);
  const [length, setLength] = useState<number>(FILM.seconds);
  const [muted, setMuted] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [awake, setAwake] = useState(false);

  // Controls show on any sign of a hand and leave when it goes still.
  const wake = useCallback(() => {
    setAwake(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setAwake(false), CONTROLS_MS);
  }, []);

  const play = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    setFailed(false);
    if (!v.getAttribute("src")) {
      const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
      const pixels = v.clientWidth * Math.min(window.devicePixelRatio || 1, 2);
      v.src = pixels > 1300 && !saveData ? FILM.large : FILM.small;
      setWaiting(true);
    }
    // A refusal here is a tap that came too soon after a pause, or a load
    // that failed; the second kind also arrives as an error event.
    v.play().catch(() => setWaiting(false));
  }, []);

  const toggle = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) play(); else v.pause();
    wake();
  };

  const seek = (to: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = to;
    setTime(to);
    wake();
  };

  const fullScreen = () => {
    const root = rootRef.current;
    const v = videoRef.current as PhoneVideo | null;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else if (root?.requestFullscreen) root.requestFullscreen().catch(() => {});
    else v?.webkitEnterFullscreen?.();
  };

  useEffect(() => {
    const v = videoRef.current;
    const root = rootRef.current;
    if (!v || !root) return;
    const captions = v.textTracks[0];
    const onCue = () => {
      const cue = captions.activeCues?.[0] as VTTCue | undefined;
      setCaption(cue?.text ?? "");
    };
    // "hidden" is not off: the cues still fire, the browser just does not
    // draw them, because the page does.
    const own = () => { captions.mode = "hidden"; };
    const theirs = () => { captions.mode = "showing"; };
    if (captions) { own(); captions.addEventListener("cuechange", onCue); }
    v.addEventListener("webkitbeginfullscreen", theirs);
    v.addEventListener("webkitendfullscreen", own);

    // Scrolled past: a voice from nowhere is worse than a paused film.
    const obs = typeof IntersectionObserver === "undefined" ? null
      : new IntersectionObserver(([e]) => { if (!e.isIntersecting && !v.paused && !document.fullscreenElement) v.pause(); });
    obs?.observe(root);
    return () => {
      captions?.removeEventListener("cuechange", onCue);
      v.removeEventListener("webkitbeginfullscreen", theirs);
      v.removeEventListener("webkitendfullscreen", own);
      obs?.disconnect();
      clearTimeout(hideTimer.current);
    };
  }, []);

  const running = state === "playing";
  const started = state !== "idle";
  const { base, sizes } = FILM.cover;

  return (
    <section
      ref={rootRef}
      id="film"
      className="film"
      data-state={state}
      data-awake={awake || undefined}
      aria-label={FILM.title}
      onPointerMove={running ? wake : undefined}
    >
      <div className="film-screen">
        <div className="film-stage">
          <video
            ref={videoRef}
            className="film-video"
            width={FILM.width}
            height={FILM.height}
            preload="none"
            playsInline
            onClick={started && state !== "ended" ? toggle : undefined}
            onPlaying={() => {
              setState("playing"); setWaiting(false); wake();
              if (!counted.current.played) { counted.current.played = true; track("film_played"); }
            }}
            onPause={e => { if (!e.currentTarget.ended) setState("paused"); }}
            onWaiting={() => setWaiting(true)}
            onCanPlay={() => setWaiting(false)}
            onTimeUpdate={e => setTime(e.currentTarget.currentTime)}
            onDurationChange={e => { if (Number.isFinite(e.currentTarget.duration)) setLength(e.currentTarget.duration); }}
            onVolumeChange={e => setMuted(e.currentTarget.muted)}
            onEnded={() => {
              setState("ended"); setCaption("");
              if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
              if (!counted.current.finished) { counted.current.finished = true; track("film_finished"); }
            }}
            onError={e => { e.currentTarget.removeAttribute("src"); setState("idle"); setWaiting(false); setFailed(true); }}
          >
            <track kind="captions" src={FILM.captions} srcLang="en" label="English" />
          </video>

          {!started && (
            <button type="button" className="film-open" onClick={play} aria-label={`Play ${FILM.title}, ${clock(FILM.seconds)}, with sound`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="film-cover"
                src={`${base}-1080.webp`}
                srcSet={sizes.map(w => `${base}-${w}.webp ${w}w`).join(", ")}
                sizes="(min-width: 1300px) 1236px, 100vw"
                width={FILM.width}
                height={FILM.height}
                alt=""
                loading="lazy"
                decoding="async"
              />
              <span className="film-go" data-waiting={waiting || undefined}>
                <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.5 4.6v14.8c0 .8.9 1.3 1.6.9l11.7-7.400a1.050 1.050 0 0 0 0-1.800L9.1 3.700c-.7-.4-1.6.1-1.6.9z" /></svg>
              </span>
            </button>
          )}

          {started && waiting && running && <span className="film-spin" aria-hidden="true" />}

          {state === "ended" && (
            <div className="film-end">
              <p>What are you about to buy?</p>
              <button type="button" className="btn-primary film-scan" onClick={onScan}>Scan a product</button>
              <button type="button" className="btn-ghost film-again" onClick={() => { seek(0); play(); }}>Watch again</button>
            </div>
          )}

          {(running || state === "paused") && (
            <div className="film-controls" onFocus={wake}>
              <button type="button" className="film-btn" onClick={toggle} aria-label={running ? "Pause" : "Play"}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  {running ? <path d="M7 5h3.500v14H7zM13.5 5H17v14h-3.500z" /> : <path d="M8 5v14l11-7z" />}
                </svg>
              </button>
              <input
                type="range" className="film-seek" min={0} max={length} step={0.1} value={Math.min(time, length)}
                onChange={e => seek(Number(e.target.value))}
                aria-label="Position in the film" aria-valuetext={`${clock(time)} of ${clock(length)}`}
                style={{ "--at": `${(100 * Math.min(time, length)) / length}%` } as React.CSSProperties}
              />
              <span className="film-time tnum" aria-hidden="true">{clock(time)}<i> / {clock(length)}</i></span>
              <button type="button" className="film-btn" aria-pressed={muted} aria-label="Mute"
                onClick={() => { const v = videoRef.current; if (v) v.muted = !v.muted; wake(); }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 9.500v5h3.500L12 18.500v-13L7.5 9.500z" fill="currentColor" />
                  {muted ? <path d="M16 9.500l5 5m0-5l-5 5" /> : <path d="M15.8 9a4.2 4.2 0 0 1 0 6M18.4 6.500a7.8 7.8 0 0 1 0 11" />}
                </svg>
              </button>
              <button type="button" className="film-btn" onClick={fullScreen} aria-label="Full screen">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
              </button>
            </div>
          )}
        </div>

        {/* The words, where the film has them: one line, under the picture. */}
        <div className="film-words">
          {failed ? <p role="alert">The film did not load. Check your connection and press play again.</p>
            : started ? <p aria-hidden="true" key={caption}>{caption}</p>
            : <p className="film-hint">Watch the introduction <span>{clock(FILM.seconds)}, with sound</span></p>}
        </div>
      </div>
    </section>
  );
}
