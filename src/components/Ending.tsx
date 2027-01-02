"use client";

import { useEffect, useRef } from "react";
import Market from "@/components/Market";

/**
 * THE LAST THING ON THE PAGE.
 *
 * People remember the strongest moment of an experience and its end
 * (Kahneman's peak-end rule), so the page ends on the promise kept: the hall
 * is dark, they arrive, and everything in it lights up. No button: the bar at
 * the foot of the screen has it already.
 */
export default function Ending() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    el.dataset.dark = "";
    const sight = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.dataset.lit = ""; delete el.dataset.dark; sight.disconnect(); } }, { threshold: 0.6 });
    sight.observe(el);
    return () => sight.disconnect();
  }, []);
  return (
    <section ref={root} className="ending">
      <Market last />
      <p className="ending-line"><span>The real price was hiding.</span> <span>Now you can see it.</span></p>
    </section>
  );
}
