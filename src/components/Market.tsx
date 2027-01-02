"use client";

import { useEffect, useRef } from "react";
import { clamp, ease, mix } from "@/lib/gl";

/**
 * THE MARKET BEHIND THE FIRST SCREEN.
 *
 * The hall every scan happens in (src/lib/hall.ts), seen from the door: the
 * lights come on as the page opens, light runs out over everything for sale,
 * and it leans with the hand that moves over it. Pressing "Scan a product"
 * is walking in: the scan screen is drawn with the same code.
 *
 * It is scenery. The page is complete without it, so it loads last, stops
 * when it is out of sight, holds still for anyone who asked for less motion,
 * and never appears on a device that cannot draw it or is saving data.
 *
 * `last` is the same hall at the other end of the page, in the dark until
 * someone gets there. Then everything for sale lights up at once.
 */
export default function Market({ last: closing = false }: { last?: boolean }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current, hero = el?.parentElement;
    if (!el || !hero) return;
    const net = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (net?.saveData) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let gone = false, seen = !closing, frame = 0, end = () => {};

    const open = async () => {
      const canvas = document.createElement("canvas");
      el.replaceChildren(canvas);
      const { openWorld, COLOUR, FAR } = await import("@/lib/hall");
      if (gone) return;
      const small = window.innerWidth < 700;
      const world = await openWorld(canvas, small, small ? 34 : 70);
      if (gone) { world.stop(); return; }
      let last = 0, t = 0, fly = 0, speed = 1, pulse = 0, rest = 0, hurry = 0, scale = 1, slow = 16, lean = 0, tilt = 0, aimX = 0, aimY = 0;

      const draw = (now: number) => {
        const raw = last ? now - last : 16, dt = Math.min(0.05, raw / 1000);
        last = now; t += dt;
        slow = raw < 200 ? slow * 0.95 + raw * 0.05 : slow;
        // Too much for this device even at half the pixels: the page goes on without it.
        if (t > 1.5 && slow > 27) { if (scale < 0.5) { el.removeAttribute("data-on"); seen = false; return; } scale *= 0.8; slow = 16; }
        const W = canvas.clientWidth, H = canvas.clientHeight;
        if (!W || !H) return;
        speed = mix(speed, hurry > 0 ? 13 : 1.1, 1 - Math.exp(-dt * 2.2)); hurry -= dt; fly += speed * dt;
        if (pulse > FAR * 1.2) { rest -= dt; if (rest <= 0) pulse = 0; } else { pulse += dt * (20 + pulse * 0.55); rest = 3.4; }
        if (closing && !hero.hasAttribute("data-lit")) { t = Math.min(t, 0.02); pulse = -4; }
        lean = mix(lean, aimX, 1 - Math.exp(-dt * 2.4)); tilt = mix(tilt, aimY, 1 - Math.exp(-dt * 2.4));
        world.draw({
          t: calm ? 3 : t, W, H, ratio: Math.min(small ? 1.6 : 1.3, window.devicePixelRatio || 1) * scale, F: 0.55 * H + 0.34 * W, hz: H * (closing ? 0.72 : small ? 0.6 : 0.78) + tilt * 10,
          fly, wave: calm ? FAR * 1.2 : closing ? (t < 0.03 ? -10 : 9 * t + 26 * t * t) : 16 * t + 16 * t * t, pulse: calm ? -40 : pulse, kill: -10, quiet: 0,
          dawn: closing ? 0.25 + 0.75 * ease(0, 1.6, calm ? 2 : t) : 0.9 * ease(0, 2, calm ? 2 : t), pool: [0, 9, 0], tint: COLOUR.violet, ex: closing ? 1.15 : 0.92, fringe: 0.0012, zoom: 1, shake: [0, 0], pan: lean * 0.035, glass: [], beams: [],
        });
        el.setAttribute("data-on", "");
      };
      const loop = (now: number) => { draw(now); if (!gone && seen && !document.hidden) frame = requestAnimationFrame(loop); };
      const go = () => { cancelAnimationFrame(frame); last = 0; if (!calm && seen && !document.hidden) frame = requestAnimationFrame(loop); };

      const onMove = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; const r = hero.getBoundingClientRect(); aimX = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); aimY = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1); };
      const onOver = (e: Event) => { if ((e.target as Element).closest?.(".cta-big")) { hurry = 0.9; if (pulse > FAR * 0.5) pulse = 0; } };
      const sight = new IntersectionObserver(([x]) => { seen = x.isIntersecting; go(); }, { rootMargin: "80px" });
      const size = new ResizeObserver(() => { if (calm) draw(performance.now()); });
      hero.addEventListener("pointermove", onMove); hero.addEventListener("pointerover", onOver);
      document.addEventListener("visibilitychange", go); sight.observe(hero); size.observe(el);
      if (calm) draw(performance.now()); else go();
      end = () => {
        hero.removeEventListener("pointermove", onMove); hero.removeEventListener("pointerover", onOver);
        document.removeEventListener("visibilitychange", go); sight.disconnect(); size.disconnect(); world.stop();
      };
    };

    // After the page itself: the headline and the button never wait for it.
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 400));
    const start = () => idle(() => { if (!gone) open().catch(() => el.replaceChildren()); });
    let near: IntersectionObserver | undefined;
    if (closing) {
      near = new IntersectionObserver(([x]) => { if (x.isIntersecting) { near?.disconnect(); seen = true; start(); } }, { rootMargin: "700px 0px" });
      near.observe(hero);
    } else if (document.readyState === "complete") start(); else window.addEventListener("load", start, { once: true });
    return () => { gone = true; near?.disconnect(); cancelAnimationFrame(frame); window.removeEventListener("load", start); end(); el.removeAttribute("data-on"); };
  }, [closing]);

  return <div className="market" ref={box} aria-hidden="true" />;
}
