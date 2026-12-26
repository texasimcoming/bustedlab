"use client";

import { useEffect, useRef, useState } from "react";

// THREE TRICKS, DONE IN THE OPEN.
// A countdown that starts again, a stock number and an old price, all of them
// invented by us and each one saying so. Seeing how a trick is made is what
// stops it working the next time. It stands right before our own price, which
// has no timer. The page shows it only when none of its own numbers is a
// placeholder any more (see allReal in page.tsx).
const SECONDS = 7;

export default function FakeOffer() {
  const ref = useRef<HTMLElement>(null);
  const [left, setLeft] = useState(SECONDS);
  const [rounds, setRounds] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    let timer: ReturnType<typeof setInterval> | undefined;
    let now = SECONDS;
    const obs = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (!entry.isIntersecting) return;
      timer = setInterval(() => {
        now -= 1;
        if (now < 0) { now = SECONDS; setRounds((r) => r + 1); }
        setLeft(now);
      }, 1000);
    }, { threshold: 0.35 });
    obs.observe(el);
    return () => { obs.disconnect(); clearInterval(timer); };
  }, []);

  return (
    <section ref={ref} className="band fake reveal" aria-label="How urgency is made">
      <h2 className="h-big">We made these up.<br />So can any shop.</h2>
      <ul>
        <li data-out={rounds > 0 || undefined}>
          <s aria-hidden="true" className="tnum">Ends in 00:0{left}</s>
          <span>{rounds > 0 ? "It started again. Nothing ended." : "Watch it reach zero."}</span>
        </li>
        <li data-out>
          <s>Only 3 left</s>
          <span>We typed a three.</span>
        </li>
        <li data-out>
          <s className="tnum">Was $199.99</s>
          <span>Nobody ever paid that.</span>
        </li>
      </ul>
      <p>Ours has no timer. Take as long as you like.</p>
    </section>
  );
}
