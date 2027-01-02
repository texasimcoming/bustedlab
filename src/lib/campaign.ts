/**
 * THE CAMPAIGN: what gets posted, in which words, and what each post taught.
 *
 * A post is one catch (a scan that ended in a verdict against the price), the
 * film made from it (your-film.ts), and the words for each place it goes. The
 * first line on screen decides whether anybody stays, so that line is the one
 * thing tested. Each way of opening is a bet; the results of every post that
 * went out decide how often it is made again. What works is used more, what
 * does not is used less, and nothing is ever ruled out for good, because a
 * feed changes its taste.
 *
 * Everything said is something the scan measured (brain.ts, refuse). No shop
 * is named and nobody is accused, in any post.
 */
import { refuse, type Case } from "./brain.ts";
import { formatOriginalPrice } from "./verdict-copy.ts";

export const ROOMS = ["tiktok", "instagram", "youtube", "x"] as const;
export type Room = (typeof ROOMS)[number];
export const isRoom = (v: unknown): v is Room => typeof v === "string" && (ROOMS as readonly string[]).includes(v);

/** How long the words may be there, how many tags help, and whether a link in the text can be tapped. */
export const ROOM_RULES: Record<Room, { name: string; max: number; tags: number; link: boolean }> = {
  tiktok: { name: "TikTok", max: 150, tags: 3, link: false },
  instagram: { name: "Instagram", max: 180, tags: 3, link: false },
  youtube: { name: "YouTube Shorts", max: 80, tags: 0, link: false },
  x: { name: "X", max: 200, tags: 0, link: true },
};

// ── THE OPENINGS ──

export const HOOKS = ["guess", "ask", "would", "twins", "gap", "before"] as const;
export type Hook = (typeof HOOKS)[number];
const money = (c: Case, n: number) => formatOriginalPrice({ amount: n, currency: c.currency });
const OPENINGS: Record<Hook, { why: string; exact?: boolean; say: (c: Case) => string }> = {
  guess: { why: "A question with the answer three seconds away", say: () => "Guess what this sells for" },
  ask: { why: "Says it flat and lets the price land", say: () => "This is what they want for it" },
  would: { why: "Makes the viewer decide before they know", say: () => "Would you pay this for it?" },
  twins: { why: "A contradiction that has to be resolved", exact: true, say: () => "Same product. Two prices." },
  gap: { why: "What the difference costs, first", exact: true, say: c => `${money(c, c.asked - c.other)} more. Same product.` },
  before: { why: "Useful to somebody about to pay", say: () => "Before you buy this" },
};
export const hookWhy = (hook: Hook): string => OPENINGS[hook].why;
export const openingFor = (hook: Hook, c: Case): string => OPENINGS[hook].say(c);
/** "Same product" is only ever said of an exact match. */
export const hooksFor = (c: Case): Hook[] => HOOKS.filter(h => !OPENINGS[h].exact || c.matchConfidence === "exact");

// ── A POST ──

export interface Post {
  id: string; scanId: string; ts: number;
  hook: Hook; opening: string;
  words: Record<Room, string>;
  reply: string;
  /** When it went out, and how many people watched, by place. */
  out: Partial<Record<Room, number>>;
  views: Partial<Record<Room, number>>;
}
export const isPostId = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9]{8}$/.test(v);

const TAGS: Record<string, string> = {
  beauty: "#beauty", skincare: "#skincare", fitness: "#fitness", tech: "#gadgets", fashion: "#fashion",
  accessories: "#accessories", home: "#homefinds", pet: "#pets", food: "#kitchen", other: "#onlineshopping",
};

/** Words written in advance, all true of any catch, for when none come back from the brain. */
function plainWords(c: Case, room: Room, turn: number): string {
  const a = money(c, c.asked), b = money(c, c.other), gap = money(c, c.asked - c.other), ship = c.delivery ?? "before delivery";
  const it = c.matchConfidence === "exact" ? "The same product" : "A close match";
  const all = {
    tiktok: [
      `${a} here, ${b} at another shop, ${ship}. What was the last thing you bought without checking?`,
      `${it} is ${b} somewhere else, ${ship}. Would you still pay ${a}?`,
      `${a} or ${b}, ${ship}. It depends which shop you found first. Which one did you find?`,
    ],
    instagram: [
      `Send this to the friend with too many tabs open. ${a} here, ${b} at another shop, ${ship}.`,
      `${gap} is the price of not looking. ${it}: ${b} at another shop, ${ship}.`,
      `They ask ${a}. ${it} at another shop: ${b}, ${ship}. Worth the difference or not?`,
    ],
    youtube: [`They ask ${a}. Another shop asks ${b}.`, `${a} here, ${b} at another shop`, `${a} or ${b}: two shops, one question`],
    x: [
      `${it}. ${a} at one shop, ${b} at another, ${ship}. Explain the ${gap}.`,
      `Somebody will pay ${a} for this today. Another shop asks ${b}, ${ship}.`,
      `Name one thing about it that is worth ${gap} more. ${a} here, ${b} at another shop, ${ship}.`,
    ],
  }[room];
  return all[turn % all.length];
}

/** The text as it is pasted: the words, then the link or the tags that place has use for. */
export function forRoom(text: string, room: Room, category: string, link: string): string {
  const rule = ROOM_RULES[room];
  const tags = ["#bustedlab", TAGS[category] ?? TAGS.other, "#pricecheck"].slice(0, rule.tags).join(" ");
  return [text, rule.link ? link : "", tags].filter(Boolean).join("\n");
}

/** Every text checked against the case. One that fails is replaced, never repaired. */
export function settleWords(c: Case, written: Partial<Record<Room, unknown>> | null, turn: number): Record<Room, string> {
  const out = {} as Record<Room, string>;
  ROOMS.forEach((room, i) => {
    const text = typeof written?.[room] === "string" ? (written[room] as string).replace(/\s*[\u2013\u2014]\s*/g, ", ").replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ").trim() : "";
    out[room] = refuse(text, c, { max: ROOM_RULES[room].max, card: true }) ? plainWords(c, room, turn + i) : text;
  });
  return out;
}

// ── WHAT IT LEARNED ──

export interface HookResult { hook: Hook; posts: number; /** Times the usual views, 1 being the usual. */ lift: number | null }
const median = (list: number[]): number => { const s = [...list].sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : 0; };

/**
 * How far above or below its own channel's usual each post went, in doublings.
 * Views are wildly uneven, so a post with a hundred times the usual counts as
 * six or seven steps up and not as a hundred ordinary posts.
 */
function steps(posts: readonly Post[]): { hook: Hook; step: number }[] {
  return ROOMS.flatMap(room => {
    const seen = posts.filter(p => typeof p.views[room] === "number");
    const usual = median(seen.map(p => p.views[room]!));
    return seen.length < 2 ? [] : seen.map(p => ({ hook: p.hook, step: Math.log2((p.views[room]! + 10) / (usual + 10)) }));
  });
}

export function hookResults(posts: readonly Post[]): HookResult[] {
  const all = steps(posts);
  return HOOKS.map(hook => {
    const mine = all.filter(s => s.hook === hook);
    return { hook, posts: mine.length, lift: mine.length ? Math.round(2 ** (mine.reduce((n, s) => n + s.step, 0) / mine.length) * 10) / 10 : null };
  });
}

/** One draw from a bell curve. */
const draw = (rand: () => number): number => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
/** Ordinary posts already swing by about four times either way, which is two doublings. */
const SWING = 2, PRIOR = 4;

/**
 * The opening for the next post (Thompson sampling): each one is given a
 * plausible strength from its own record, wide while little is known and
 * narrow once much is, and the strongest draw is used. So a new opening still
 * gets its turns and a proven one gets most of them, with no rule to tune.
 * Never the one just used twice running: a page of identical openings is a
 * page people leave.
 */
export function nextHook(posts: readonly Post[], allowed: readonly Hook[], rand: () => number = Math.random): Hook {
  const last = [...posts].sort((a, b) => b.ts - a.ts).slice(0, 2).map(p => p.hook);
  const open = allowed.filter(h => !(last.length === 2 && last[0] === h && last[1] === h));
  const all = steps(posts);
  let best = open[0], top = -Infinity;
  for (const hook of open) {
    const mine = all.filter(s => s.hook === hook), n = mine.length + PRIOR;
    const score = mine.reduce((sum, s) => sum + s.step, 0) / n + (SWING / Math.sqrt(n)) * draw(rand);
    if (score > top) { top = score; best = hook; }
  }
  return best;
}

/** How strong a catch is as a post: a big gap, in real money, proven the same, with more than one witness. */
export function strength(r: { markup: number; savings: number; matchConfidence: string; imageUrl?: string; priceTyped?: boolean; verdict: string; proof?: { samePhoto?: unknown[] } }): number {
  if (r.priceTyped || r.verdict === "FAIR" || !r.imageUrl || !(r.savings >= 5) || r.matchConfidence === "unverified") return 0;
  return Math.log2(1 + r.markup / 100) * 2 + Math.log2(r.savings) + (r.matchConfidence === "exact" ? 2 : 0) + Math.min(2, r.proof?.samePhoto?.length ?? 0);
}
