"use client";

import type { EventName } from "@/lib/analytics";
import { detectSource, type TrafficSource } from "@/lib/source";

/**
 * The visit's channel (src/lib/source.ts), worked out once per page load and
 * held in memory only: nothing is written to the device. The whole funnel,
 * from landing to checkout, happens on one page, and a visitor who moves from
 * a shared verdict to the scanner is recognised by the address they came from.
 */
let pageSource: TrafficSource | null = null;
export function visitSource(): TrafficSource {
  if (typeof location === "undefined") return "direct";
  if (!pageSource) {
    pageSource = detectSource({
      search: location.search, path: location.pathname, referrer: document.referrer,
      userAgent: navigator.userAgent, host: location.hostname,
    });
  }
  return pageSource;
}

/** Which of our own posts the visit came from (?p= on its link), read once and held in memory like the channel. */
let pagePost: string | null = null;
function visitPost(): string | undefined {
  pagePost ??= /^[a-z0-9]{8}$/.exec(new URLSearchParams(location.search).get("p") || "")?.[0] ?? "";
  return pagePost || undefined;
}

/** The shared scan a friend sent them, when that is the page the visit began on (invites.ts). */
let pageScan: string | null = null;
export function visitShare(): string {
  pageScan ??= typeof location === "undefined" ? "" : /^\/scan\/([a-z0-9]{8,48})$/.exec(location.pathname)?.[1] ?? "";
  return pageScan;
}

/**
 * The client half of the counter. Three lines of real work and one important
 * choice inside them.
 *
 * sendBeacon, not fetch. The most valuable of the three events is the purchase
 * click, and that click is immediately followed by a navigation away from the
 * page. A fetch() started in that handler is cancelled the moment the browser
 * begins unloading, so the single event that sits closest to revenue would be
 * the one that never arrived. sendBeacon is queued by the browser and survives
 * unload, which is the entire reason the API exists.
 *
 * Fire and forget in every sense: no await, no error path, no return value.
 * Nothing on this page should ever slow down or break because a counter did.
 */
export function track(event: EventName): void {
  if (typeof window === "undefined") return;
  try {
    const body = JSON.stringify({ event, source: visitSource(), post: visitPost() });
    visitShare();
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/event", new Blob([body], { type: "application/json" }));
      return;
    }
    void fetch("/api/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* a counter is never worth an exception */
  }
}
