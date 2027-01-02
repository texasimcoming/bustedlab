"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import SoundToggle from "@/components/SoundToggle";
import { FILM, clock } from "@/content/film";

/**
 * The one bar at the top of every page.
 *
 * On a wide screen it stays, the places are written out in it, and the one on
 * screen is underlined with the same tilted cut the verdict card has. On a
 * phone, where height is the scarce thing, it leaves when somebody scrolls
 * down and is back the moment they scroll up, and "Menu" opens every place at
 * full size with a line on what is there.
 */
const PLACES = [
  { id: "film", href: "/#film", label: "The film", note: `${clock(FILM.seconds)}, with sound` },
  { id: "how", href: "/#how", label: "How it works", note: "Watch a scan happen" },
  { id: "rules", href: "/#rules", label: "The rules", note: "What counts as busted" },
  { id: "index", href: "/the-index", label: "The Index", note: "Worst of the last 30 days" },
  { id: "price", href: "/#price", label: "Unlimited", note: "$4.99, once" },
];

export function Brand({ className = "" }: { className?: string }) {
  return (
    <Link href="/" aria-label="BustedLab home" className={`brand ${className}`}>
      {/* A fixed small mark: next/image would add an optimizer round trip for nothing. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-120.webp" alt="" width={36} height={36} className="brand-mark" />
      <span className="brand-wordmark">BustedLab</span>
    </Link>
  );
}

export default function SiteNav({ here, onScan, count, account, children }: {
  /** The page this bar is on, when it is one of the places. */
  here?: string;
  /** On the landing page scanning starts at once; anywhere else it goes there. */
  onScan?: () => void;
  /** The live count, on the landing page. */
  count?: string;
  /** Sign in, or what the visitor has. In the bar and at the foot of the menu. */
  account?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const barRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState<string | undefined>(here);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      barRef.current?.toggleAttribute("data-away", y > last && y > 120);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Which part of the landing page is in the middle of the screen.
  useEffect(() => {
    if (here) return;
    const parts = PLACES.map(p => document.getElementById(p.id)).filter(el => el !== null);
    if (!parts.length || typeof IntersectionObserver === "undefined") return;
    const seen = new Set<string>();
    const obs = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) seen.add(e.target.id); else seen.delete(e.target.id);
      setAt([...seen].pop());
    }, { rootMargin: "-45% 0px -45% 0px" });
    parts.forEach(el => obs.observe(el));
    return () => obs.disconnect();
  }, [here]);

  const close = () => menuRef.current?.close();

  return (
    <>
      <nav className="site-nav" ref={barRef} aria-label="Main">
        <Brand />
        <div className="nav-links">
          {PLACES.map(p => (
            <a key={p.id} href={p.href} aria-current={at === p.id ? (here ? "page" : "true") : undefined}>{p.label}</a>
          ))}
        </div>
        <div className="nav-right">
          {count && <span className="nav-count live-count"><span className="live-dot animate-pulse" /><span className="tnum">{count}</span></span>}
          {onScan && <span className="nav-sound"><SoundToggle /></span>}
          {account}
          {children}
          <button type="button" className="nav-menu" aria-haspopup="dialog" onClick={() => menuRef.current?.showModal()}>Menu</button>
        </div>
      </nav>

      <dialog ref={menuRef} className="menu" aria-label="Menu">
        <div className="menu-top">
          <Brand />
          <button type="button" className="nav-menu" onClick={close}>Close</button>
        </div>
        <ul>
          <li>
            {onScan
              ? <button type="button" onClick={() => { close(); onScan(); }}><b>Scan a product</b><span>Photo or link</span></button>
              : <Link href="/"><b>Scan a product</b><span>Photo or link</span></Link>}
          </li>
          {PLACES.map(p => (
            <li key={p.id}>
              <a href={p.href} onClick={close} aria-current={at === p.id ? (here ? "page" : "true") : undefined}><b>{p.label}</b><span>{p.note}</span></a>
            </li>
          ))}
        </ul>
        <div className="menu-foot">
          {onScan && <SoundToggle />}
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/dmca">DMCA</Link>
        </div>
      </dialog>
    </>
  );
}
