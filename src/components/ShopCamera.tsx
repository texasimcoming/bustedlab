"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { closest, currencyHere, nextCurrency, readFrame, symbolOf, typedPrice, type Reading } from "@/lib/viewfinder";

// ════════════════════════════════════════════════════════════════
// SCANNING A REAL THING, IN A REAL SHOP.
//
// A screenshot carries its price; an object on a shelf does not, and without
// an asking price there is no verdict. So this is two moments on one picture:
// take it, then say what they want for it.
//
// The picture is a price from the start. A ruler runs up its edge, and the
// moment a price is typed the ruler is marked to scale: the whole height of the
// photo is what the shop asks. The verdict card then cuts that same picture at
// what the thing sells for (card-face.ts). Nobody has to be told how the card
// works, because they built the first half of it.
//
// The words over the live picture are measurements of it (viewfinder.ts), not
// a script: too dark, moving, out of focus, or good.
// ════════════════════════════════════════════════════════════════

export interface Shot {
  file: File;
  preview: string;
  intent: "verdict" | "finder";
  asked?: { amount: string; currency: string };
}

interface Props {
  onShot: (shot: Shot) => void;
  onClose: () => void;
  /** Opens the photo library instead. */
  onLibrary: () => void;
}

const WORDS: Record<Reading, string> = {
  waking: "Point it at the product",
  dark: "Too dark to read",
  moving: "Hold still",
  soft: "Out of focus. Move back a little",
  good: "Got it. Take the shot",
};
const LONG_EDGE = 1920;

export default function ShopCamera({ onShot, onClose, onLibrary }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const shell = useRef<HTMLDivElement>(null);
  const [reading, setReading] = useState<Reading>("waking");
  const [blocked, setBlocked] = useState(false);
  const [torch, setTorch] = useState<boolean | null>(null);
  const [shot, setShot] = useState<{ file: File; preview: string } | null>(null);
  const [typed, setTyped] = useState("");
  const [currency, setCurrency] = useState(currencyHere);

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, []);

  // The camera, for as long as there is something to aim.
  useEffect(() => {
    if (shot) return;
    let gone = false;
    (async () => {
      try {
        const live = await navigator.mediaDevices.getUserMedia({
          audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1440 } },
        });
        if (gone) { live.getTracks().forEach((t) => t.stop()); return; }
        stream.current = live;
        const track = live.getVideoTracks()[0];
        if ((track.getCapabilities?.() as { torch?: boolean } | undefined)?.torch) setTorch(false);
        if (video.current) {
          video.current.srcObject = live;
          await video.current.play().catch(() => {});
        }
      } catch {
        if (!gone) setBlocked(true);
      }
    })();
    return () => { gone = true; stop(); };
  }, [shot, stop]);

  // Measures the picture about six times a second.
  useEffect(() => {
    if (shot || blocked) return;
    const read = readFrame();
    const timer = setInterval(() => { if (video.current) setReading(read(video.current)); }, 160);
    return () => clearInterval(timer);
  }, [shot, blocked]);

  // A dialog over the page: it takes the keyboard, and the page under it stays put.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    shell.current?.focus();
    return () => { document.body.style.overflow = overflow; before?.focus?.(); };
  }, []);

  // The shutter goes away with the shot and the keypad with a retake, and the
  // keyboard would go with them. It stays in the dialog, which then reads out
  // its new question.
  useEffect(() => { shell.current?.focus(); }, [shot]);

  const take = async () => {
    const v = video.current;
    if (!v?.videoWidth) return;
    const scale = Math.min(1, LONG_EDGE / Math.max(v.videoWidth, v.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(v.videoWidth * scale);
    canvas.height = Math.round(v.videoHeight * scale);
    canvas.getContext("2d")!.drawImage(v, 0, 0, canvas.width, canvas.height);
    navigator.vibrate?.(18);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.9));
    if (!blob) return;
    setTorch(null);
    setShot({ file: new File([blob], "scan.jpg", { type: "image/jpeg" }), preview: canvas.toDataURL("image/jpeg", 0.85) });
  };

  const flip = async () => {
    const track = stream.current?.getVideoTracks()[0];
    try {
      await track?.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] });
      setTorch(!torch);
    } catch { setTorch(null); }
  };

  const press = useCallback((key: string) => setTyped((t) => {
    if (key === "back") return t.slice(0, -1);
    if (key === ".") return t.includes(".") ? t : `${t || "0"}.`;
    const next = t === "0" ? key : t + key;
    return typedPrice(next) ? next : t;
  }), []);
  const amount = Number(typed);
  const priced = amount >= 0.5;
  const send = useCallback((intent: Shot["intent"], withPrice: boolean) => {
    if (shot) onShot({ ...shot, intent, ...(withPrice ? { asked: { amount: typed, currency } } : {}) });
  }, [shot, onShot, typed, currency]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { onClose(); return; }
    if (e.key === "Tab" && shell.current) {
      const stops = [...shell.current.querySelectorAll<HTMLElement>("button:not(:disabled)")];
      const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
      if (document.activeElement === edge || document.activeElement === shell.current) {
        e.preventDefault();
        (e.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
      }
      return;
    }
    if (!shot) return;
    if (/^[0-9]$/.test(e.key)) press(e.key);
    else if (e.key === "." || e.key === ",") press(".");
    else if (e.key === "Backspace") press("back");
  };

  const symbol = symbolOf(currency);
  const scale = priced ? closest(amount) : [];

  return (
    <div className="cam" ref={shell} role="dialog" aria-modal="true" aria-label={shot ? "What are they asking?" : "Scan a product"} tabIndex={-1} onKeyDown={onKey}>
      <div className={`cam-view${shot ? " cam-view-held" : ""}`}>
        {shot
          // A local picture that was just taken.
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={shot.preview} alt="Your photo" className="cam-picture cam-flash" />
          : <video ref={video} className="cam-picture" playsInline muted autoPlay />}

        <div className="cam-ruler" aria-hidden="true">
          {(scale.length > 0 ? scale : Array.from({ length: 11 }, (_, i) => ({ at: (i + 1) / 12, label: "", long: i % 5 === 4 }))).map((m) => (
            <i key={m.at.toFixed(4)} className={m.long ? "long" : ""} style={{ bottom: `${m.at * 100}%` }}>{m.label && <b>{symbol}{m.label}</b>}</i>
          ))}
        </div>

        <button type="button" className="cam-round cam-close" onClick={onClose} aria-label="Close the camera">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        </button>

        {!shot && !blocked && <p className="cam-say" role="status" data-good={reading === "good" || undefined}>{WORDS[reading]}</p>}
        {!shot && blocked && (
          <div className="cam-blocked">
            <p className="cam-ask">The camera is closed to us here.</p>
            <p>Allow it in your browser, or use a photo. It works just as well.</p>
            <button type="button" className="cam-go" onClick={onLibrary}>Choose a photo</button>
          </div>
        )}
      </div>

      {!shot ? (
        <div className="cam-deck">
          <button type="button" className="cam-side" onClick={onLibrary}>Photos</button>
          <button type="button" className="cam-shutter" data-good={reading === "good" || undefined} onClick={take} disabled={blocked || reading === "waking"} aria-label="Take the photo" />
          {torch === null ? <span className="cam-side" /> : <button type="button" className="cam-side" aria-pressed={torch} onClick={flip}>{torch ? "Light off" : "Light"}</button>}
        </div>
      ) : (
        <div className="cam-price">
          <div className="cam-line">
            <h2 className="cam-ask">What are they asking?</h2>
            <button type="button" className="cam-again" onClick={() => { setShot(null); setTyped(""); setReading("waking"); }}>Retake</button>
          </div>
          <div className="cam-line cam-sum">
            <output className={typed ? "cam-amount" : "cam-amount cam-empty"} data-long={(symbol + typed).length > 7 || undefined} aria-live="polite">{symbol}{typed || "0"}</output>
            <button
              type="button" className="cam-money" aria-label={`Currency: ${currency}. Change it`}
              onClick={() => setCurrency((c) => nextCurrency(c))}
            >{currency}</button>
          </div>
          <div className="cam-keys">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"].map((k) => (
              <button type="button" key={k} onClick={() => press(k)} aria-label={k === "back" ? "Delete" : k === "." ? "Point" : k}>{k === "back" ? "⌫" : k}</button>
            ))}
          </div>
          <button type="button" className="cam-go" disabled={!priced} onClick={() => send("verdict", true)}>
            {priced ? `Is it worth ${symbol}${amount % 1 ? amount.toFixed(2) : amount.toLocaleString("en-US")}?` : "Type the price"}
          </button>
          <div className="cam-line cam-else">
            <button type="button" onClick={() => send("verdict", false)}>It&apos;s in the photo</button>
            <button type="button" onClick={() => send("finder", false)}>No price. Find me the cheapest</button>
          </div>
        </div>
      )}
    </div>
  );
}
