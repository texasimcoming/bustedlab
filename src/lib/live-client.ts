/**
 * The browser's half of the live scan (the server's is in the scan route).
 *
 * Asks for the stream, hands each event to `onEvent` as it lands, and returns
 * an ordinary Response holding the final answer with its own status code, so
 * the page handles a streamed scan and a plain one with the same lines.
 */
import type { LiveEvent } from "@/lib/live-events";
import { visitShare, visitSource } from "@/lib/track";

const LIVE_TYPE = "application/x-ndjson";

type Line = LiveEvent | { t: "done"; status: number; body: unknown };

export async function fetchLive(input: string, init: RequestInit, onEvent: (event: LiveEvent) => void): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("Accept", `${LIVE_TYPE}, application/json`);
  // The channel, as one word (source.ts): the card is worded for where it will be read.
  headers.set("x-from", visitSource());
  if (visitShare()) headers.set("x-shared-scan", visitShare());
  const res = await fetch(input, { ...init, headers });
  if (!(res.headers.get("content-type") || "").includes(LIVE_TYPE)) return res;

  let final: Response | null = null;
  const take = (raw: string) => {
    if (!raw.trim()) return;
    let line: Line;
    try {
      line = JSON.parse(raw) as Line;
    } catch {
      return;
    }
    if (line.t === "done") final = new Response(JSON.stringify(line.body), { status: line.status, headers: { "Content-Type": "application/json" } });
    else onEvent(line);
  };

  if (!res.body) {
    (await res.text()).split("\n").forEach(take);
  } else {
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let rest = "";
    for (;;) {
      const { value, done } = await reader.read();
      rest += decoder.decode(value, { stream: !done });
      const lines = rest.split("\n");
      rest = lines.pop() || "";
      lines.forEach(take);
      if (done) break;
    }
    take(rest);
  }
  // The stream closed without an answer: the connection dropped mid-scan.
  if (!final) throw new TypeError("the scan stream ended without an answer");
  return final;
}
