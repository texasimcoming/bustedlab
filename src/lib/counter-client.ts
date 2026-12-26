import { visitSource } from "@/lib/track";

/** The browser's side of the negotiator (api/counter). Null means: use the words written in advance. */
async function ask<T>(body: Record<string, unknown>): Promise<T | null> {
  try {
    const res = await fetch("/api/counter", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(12_000),
    });
    return res.ok ? ((await res.json()) as { answer: T | null }).answer : null;
  } catch {
    return null;
  }
}

export interface Exchange { they: string; you: string; why?: string }

export const answerFor = (id: string, talk: Exchange[], said: string) => ask<{ say: string; why: string }>({ id, kind: "reply", said, talk });
export const writeFor = (id: string, kind: "message" | "comment", used: string[]) => ask<string>({ id, kind, used, from: visitSource() });
/** How it ended: what works on sellers is learned from this and nothing else. */
export const tellOutcome = (id: string, won: boolean) => void ask({ id, kind: "outcome", won });
