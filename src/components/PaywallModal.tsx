"use client";

import { useEffect, useRef, useState } from "react";

// A price, stated once, very large, and nothing pushing it: no list of
// features, no countdown, no badge. Below it, the way to carry on without
// paying. On a phone it rises from the bottom, where the thumb already is.
//
// The line above the price says why the sheet is open, and only what is true:
//  - remaining 0: today's free scans are used.
//  - remaining > 0: they chose to look at the price with scans still in hand.
//  - freeTierPaused: the day's free capacity ran out for everyone.
function reason(remaining: number, freeTierPaused: boolean) {
  if (freeTierPaused) return { why: "Every free scan is taken right now.", free: "Free scans are back by midnight UTC." };
  if (remaining <= 0) return { why: "You have used today\u2019s free scans.", free: "Your free scans come back at midnight UTC." };
  return { why: "Unlimited scans", free: `Or keep your ${remaining} free scan${remaining === 1 ? "" : "s"} today.` };
}

export default function PaywallModal({
  onClose, onCheckout, onLogin, checkoutAvailable = true, remaining, freeTierPaused = false, provider,
}: {
  onClose: () => void;
  onCheckout: () => void;
  onLogin: () => void;
  checkoutAvailable?: boolean;
  /** Free scans the visitor has left today, as the server last reported. */
  remaining: number;
  freeTierPaused?: boolean;
  /** Who takes the payment, as /api/checkout reports it. */
  provider?: string;
}) {
  const { why, free } = reason(remaining, freeTierPaused);

  // A modal nobody can see how to leave reads as a trap, and a trap is the
  // opposite of the trust a $4.99 ask depends on. Escape and a visible
  // close button, plus focus moved into the dialog so keyboard and screen
  // reader users land on it.
  //
  // Runs once per opening. onClose arrives as a new function on every render
  // of the page (which re-renders whenever its scan counter ticks), so it is
  // read through a ref: re-running this on each render would pull focus out
  // of the email field below while someone is typing in it.
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
      // Tab goes round inside the sheet, not into the page behind it.
      const sheet = dialogRef.current;
      if (e.key !== "Tab" || !sheet) return;
      const stops = sheet.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], input");
      const [first, last] = [stops[0], stops[stops.length - 1]];
      const at = document.activeElement;
      if (e.shiftKey ? at === first || at === sheet : at === last || !sheet.contains(at)) {
        e.preventDefault();
        (e.shiftKey ? last : first)?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      // Back to the button that opened it, unless something else has taken over.
      if (document.activeElement === document.body) opener?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="paywall-title"
      className="sheet-backdrop"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div ref={dialogRef} tabIndex={-1} className="sheet">
        <div className="sheet-grip" aria-hidden="true" />

        <button onClick={onClose} aria-label="Close" className="sheet-close">
          <svg width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M2 2 L10 10 M10 2 L2 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>

        <div className="pay">
          <p className="pay-why">{why}</p>
          <h2 id="paywall-title" className="pay-price tnum">$4.99<span>Once.</span></h2>
          <p className="pay-terms">Priced so everyone can have it. Scan everything you buy, on every device you own. Nothing renews and nothing expires.</p>

          <button onClick={onCheckout} className="btn-primary" disabled={!checkoutAvailable} style={{ width: "100%", minHeight: "58px", borderRadius: "14px", fontSize: "17px" }}>
            {checkoutAvailable ? "Get unlimited access" : "Checkout offline"}
          </button>
          {/* Who handles the card, said next to the button that asks for it,
              and only when it is true: the link can also be Gumroad. When
              /api/checkout says it is not safe to take money, a closed door
              that says so beats a button that opens a dead tab. */}
          <p className="pay-note" data-closed={!checkoutAvailable || undefined}>
            {!checkoutAvailable ? "Payments are closed for the moment."
              : `Card, Apple Pay or Google Pay.${provider === "lemonsqueezy" ? " Secure checkout by Lemon Squeezy." : ""}`}
          </p>
          <button onClick={onClose} className="pay-free">{free}</button>
          <button
            onClick={onLogin}
            className="pay-free"
          >
            Already paid? Sign in with email
          </button>

          {/* ── INTENT CAPTURE ──
              The person reading this used the product and ran out of it. If
              they close the tab without paying, they were previously gone
              permanently. This is the last moment they are reachable, and it
              is the highest-intent audience the product will ever have. The
              ask is deliberately not a second attempt at the sale: pushing
              the same $4.99 again after a decline converts nobody and costs
              the address too. */}
          <NotifyCapture />
        </div>
      </div>
    </div>
  );
}


function NotifyCapture() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "failed">("idle");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === "sending" || state === "done") return;
    setState("sending");
    try {
      const res = await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Submitting the form IS the consent, and the label above the field
        // states what the address is used for.
        body: JSON.stringify({ email, source: "paywall", consent: true }),
      });
      setState(res.ok ? "done" : "failed");
    } catch {
      setState("failed");
    }
  };

  if (state === "done") {
    return (
      <div style={{
        marginTop: "14px", paddingTop: "14px", borderTop: "1px solid rgba(255,255,255,0.06)",
        textAlign: "center",
      }}>
        <p style={{
          fontSize: "13px", color: "var(--green)",
        }}>
          Done. We will write when there is something new.
        </p>
      </div>
    );
  }

  return (
    <div style={{ marginTop: "14px", paddingTop: "14px", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
      <p style={{ textWrap: "balance",
        fontSize: "13px", color: "var(--text-2)", marginBottom: "8px",
      }}>
        Not today? Leave your email and we will tell you what is new.
      </p>
      <form onSubmit={submit} style={{ display: "flex", gap: "6px" }}>
        <input
          type="email"
          required
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="your@email.com"
          aria-label="Email address for product updates"
          className="field"
          style={{ flex: 1, minWidth: 0, padding: "10px 12px", fontSize: "13px" }}
        />
        <button
          type="submit"
          disabled={state === "sending" || !email}
          className="btn-ghost"
          style={{
            borderRadius: "12px", padding: "10px 14px", fontSize: "13px", fontWeight: "600",
            opacity: state === "sending" || !email ? 0.4 : 1,
          }}
        >
          {state === "sending" ? "..." : "Notify"}
        </button>
      </form>
      <p style={{ textWrap: "balance",
        fontSize: "12.5px", color: "var(--text-3)", marginTop: "7px",
        lineHeight: "1.5",
      }}>
        {state === "failed" ? "That did not save. Check the address and try again." : "Product updates only. No sharing, no selling, unsubscribe any time."}
      </p>
    </div>
  );
}
