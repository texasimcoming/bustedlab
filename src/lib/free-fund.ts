import { Redis } from "@upstash/redis";
import { liftDailyBudget } from "./model-budget.ts";

/**
 * WHO PAYS FOR A FREE SCAN.
 *
 * A clip that lands sends more people in an hour than this site has had in
 * its life, and nearly all of them want one free scan. A fixed number a day
 * turns that hour into a closed door; no number at all turns it into a bill.
 * So there are two pots:
 *
 *   1. The day's own free scans: GLOBAL_DAILY_SCAN_CAP, paid for by us
 *      whatever happens. With MONTHLY_CREDIT_USD set it is more than that:
 *      see THE MONTHLY POT.
 *   2. The fund. Every sale puts FREE_SCANS_PER_SALE free scans into it,
 *      about half of what the sale leaves us. When the day's own are used,
 *      visitors draw on the fund. What is left over stays for the next day,
 *      and a refund takes its scans back out.
 *
 * So free scans grow with sales and cannot outgrow them: the more a clip
 * sells, the more people can try it, and there is no number at which it
 * stops. The credit loaded at Anthropic is the one ceiling left. A sale is
 * paid out to us weeks after the credit it spends is gone, so that credit
 * has to be there first; FUNDED_SCANS_PER_DAY, unset by default, bounds what
 * the fund may spend in a day while it is not.
 *
 * A SLOT IS TAKEN BEFORE THE SCAN, in one atomic step. It used to be read
 * before the scan and counted after it, so everyone who arrived during the
 * fifteen seconds a scan takes saw the same free slot: a thousand people at
 * once were a thousand scans past a limit of fifty. When the scan ends the
 * slot is settled to what it really cost, never to more than one: confirming
 * a product somebody else just scanned costs about a third of a fresh scan
 * and uses a third of a slot, and a scan that failed before spending
 * anything gives its slot back.
 *
 * Everything here throws when Redis cannot be reached, except where it says
 * otherwise. The caller refuses the free scan then: a cap that fails open is
 * not a cap.
 */
export const GLOBAL_DAILY_CAP = Number(process.env.GLOBAL_DAILY_SCAN_CAP || 50);
export const FREE_SCANS_PER_SALE = Number(process.env.FREE_SCANS_PER_SALE || 50);
export const FUNDED_SCANS_PER_DAY = Number(process.env.FUNDED_SCANS_PER_DAY || 0);

/** Claude's cost of an average fresh scan, measured on the labelled set (docs/PROJECT.md). */
export const FRESH_SCAN_USD = 0.041;
// What a sale leaves for the buyer's own scans on the day they buy, so a day
// of buyers does not push the engine past its daily budget: $4.24 net, less
// the free scans it funds.
const BUYERS_SHARE_USD = 2;

let _redis: Redis | null = null;
function getRedis(): Redis {
  if (!_redis) {
    _redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL || "https://placeholder.upstash.io",
      token: process.env.UPSTASH_REDIS_REST_TOKEN || "placeholder",
    });
  }
  return _redis;
}

const today = () => new Date().toISOString().slice(0, 10);
const BALANCE = "scan:fund";
const ownKey = (day: string) => `scan:global:${day}`;
const monthKey = (start: string) => `scan:month:${start}`;
const fundedKey = (day: string) => `scan:funded:${day}`;
const HISTORY_SECONDS = 60 * 60 * 24 * 400;

// ════════════════════════════════════════════════════════════════
// THE MONTHLY POT.
//
// A Claude plan can include API credit that arrives every month and is lost
// at the end of it. A fixed number a day wastes that twice: quiet days leave
// it unspent, and the one day a clip lands is turned away at the same small
// number. So the credit is one pot for the month. Three quarters of it is
// for free scans, the rest is kept for people who have paid. A day may use
// up to half of what is left when it starts, so quiet days save up for loud
// ones and no single day can empty it; the last day may use all of it. It
// never goes under GLOBAL_DAILY_SCAN_CAP, and that at 0 still pauses
// everything.
// ════════════════════════════════════════════════════════════════
const FREE_SHARE = 0.75;

/** The credit month a moment falls in: the day it began, and whether this is its last day. */
export function creditMonth(now: Date): { start: string; lastDay: boolean } {
  const renews = Math.min(28, Math.max(1, Math.round(Number(process.env.CREDIT_RENEWS_ON_DAY) || 1)));
  const startOf = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - (d.getUTCDate() < renews ? 1 : 0), renews)).toISOString().slice(0, 10);
  const start = startOf(now);
  return { start, lastDay: startOf(new Date(now.getTime() + 86_400_000)) !== start };
}

/** How many free scans today may have, given what the month had used before today. */
export function ownScansToday(usedBeforeToday: number, now: Date): number {
  const pot = ((Number(process.env.MONTHLY_CREDIT_USD) || 0) * FREE_SHARE) / FRESH_SCAN_USD;
  const left = Math.max(0, pot - usedBeforeToday);
  return Math.max(GLOBAL_DAILY_CAP, Math.floor(creditMonth(now).lastDay ? left : left / 2));
}

/** A free scan's place, taken before it runs. The day it was taken on, so a scan over midnight settles where it began. */
export interface FreeSlot { from: "day" | "fund"; day: string; month: string }

/** Adds to a counter and returns the new value; the key lives long enough to be read as history. */
async function add(key: string, amount: number): Promise<number> {
  const [value] = await getRedis().pipeline().incrbyfloat(key, amount).expire(key, HISTORY_SECONDS).exec<[number, number]>();
  return Number(value);
}

/** Takes a place for one uncached free scan, or null when there is none. */
export async function takeFreeSlot(): Promise<FreeSlot | null> {
  // GLOBAL_DAILY_SCAN_CAP=0 is the switch that pauses free scans, all of them.
  if (!(GLOBAL_DAILY_CAP > 0)) return null;
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  const month = creditMonth(now).start;
  // Both counters move in one transaction, so what the month had used before
  // today is right however many people arrive together.
  const [own, used] = (await getRedis().multi()
    .incrbyfloat(ownKey(day), 1).incrbyfloat(monthKey(month), 1)
    .expire(ownKey(day), HISTORY_SECONDS).expire(monthKey(month), HISTORY_SECONDS)
    .exec<[number, number, number, number]>()).map(Number);
  if (own - 1 < ownScansToday(used - own, now)) {
    // The engine's daily budget covers GLOBAL_DAILY_CAP; the pot pays for the rest.
    if (own > GLOBAL_DAILY_CAP) await liftDailyBudget(FRESH_SCAN_USD);
    return { from: "day", day, month };
  }
  await Promise.all([add(ownKey(day), -1), add(monthKey(month), -1)]);
  if ((await add(fundedKey(day), 1)) - 1 >= (FUNDED_SCANS_PER_DAY || Infinity)) {
    await add(fundedKey(day), -1);
    return null;
  }
  if (Number(await getRedis().incrbyfloat(BALANCE, -1)) < 0) {
    await Promise.all([getRedis().incrbyfloat(BALANCE, 1), add(fundedKey(day), -1)]);
    return null;
  }
  // A scan the fund pays for must not use up the day's own model budget.
  await liftDailyBudget(FRESH_SCAN_USD);
  return { from: "fund", day, month };
}

/**
 * Settles a place to what its scan cost Claude, and never to more than one.
 * A cost nobody knows keeps the whole place. Never throws: the scan is over,
 * and a place that is not given back costs a visitor, not us.
 */
export async function settleFreeSlot(slot: FreeSlot, claudeUsd: number | null): Promise<void> {
  if (claudeUsd === null || !(claudeUsd >= 0)) return;
  const unused = 1 - Math.min(1, claudeUsd / FRESH_SCAN_USD);
  if (unused <= 0) return;
  const back = Math.round(unused * 1000) / 1000;
  try {
    if (slot.from === "day") await Promise.all([add(ownKey(slot.day), -back), add(monthKey(slot.month), -back)]);
    else await Promise.all([add(fundedKey(slot.day), -back), getRedis().incrbyfloat(BALANCE, back)]);
  } catch {
    /* see above */
  }
}

/** One verified sale: free scans for other people, and room in today's budget for the buyer's own. */
export async function fundFromSale(): Promise<void> {
  await getRedis().incrbyfloat(BALANCE, FREE_SCANS_PER_SALE);
  await liftDailyBudget(BUYERS_SHARE_USD);
}

/** A refund takes its free scans back out. Below zero the fund is simply empty until sales fill it. */
export async function unfundRefund(): Promise<void> {
  await getRedis().incrbyfloat(BALANCE, -FREE_SCANS_PER_SALE);
}

/** Free scans used today, and what the fund holds. For the operator's numbers; zeros when Redis is down. */
export async function readFreeFund(): Promise<{ usedToday: number; ownToday: number; usedThisMonth: number; fundedToday: number; fundLeft: number }> {
  try {
    const now = new Date();
    const [own, funded, balance, month] = await getRedis().mget<(number | string | null)[]>(ownKey(today()), fundedKey(today()), BALANCE, monthKey(creditMonth(now).start));
    const n = (v: number | string | null) => Math.round((Number(v) || 0) * 10) / 10;
    return { usedToday: n(own), ownToday: ownScansToday(n(month) - n(own), now), usedThisMonth: n(month), fundedToday: n(funded), fundLeft: Math.max(0, n(balance)) };
  } catch {
    return { usedToday: 0, ownToday: GLOBAL_DAILY_CAP, usedThisMonth: 0, fundedToday: 0, fundLeft: 0 };
  }
}

// ════════════════════════════════════════════════════════════════
// ONE SCAN FOR EVERYONE WHO ASKS AT ONCE.
//
// The result cache answers the second person to scan a link, but only once
// the first has finished. A crowd arrives together: a hundred people pasting
// the link from one clip inside fifteen seconds were a hundred full scans of
// one page. The first now runs it and the rest wait for that answer.
//
// The wait can only ever save money, so it fails open: if Redis is down, or
// the first scan ends without an answer that is kept, whoever waited scans
// for themselves.
// ════════════════════════════════════════════════════════════════
const flightKey = (fingerprint: string) => `scan:flight:${fingerprint}`;
// Longer than the scan route may run, so a crashed function cannot leave a
// product nobody can scan.
const FLIGHT_SECONDS = 130;
const LOOK_EVERY_MS = 1500;
const WAIT_AT_MOST_MS = 45_000;

/** True when this request should run the scan, false when somebody else already is. */
export async function startFlight(fingerprint: string): Promise<boolean> {
  try {
    return (await getRedis().set(flightKey(fingerprint), "1", { nx: true, ex: FLIGHT_SECONDS })) === "OK";
  } catch {
    return true;
  }
}

export async function endFlight(fingerprint: string): Promise<void> {
  try {
    await getRedis().del(flightKey(fingerprint));
  } catch {
    /* it expires on its own */
  }
}

/** Waits for the scan already running. Its answer, or null when it left none. */
export async function awaitFlight<T>(fingerprint: string, read: () => Promise<T | null>, everyMs = LOOK_EVERY_MS): Promise<T | null> {
  const until = Date.now() + WAIT_AT_MOST_MS;
  try {
    while (Date.now() < until) {
      await new Promise(resolve => setTimeout(resolve, everyMs));
      // Asked in this order: the answer is written before the flight ends.
      const flying = await getRedis().exists(flightKey(fingerprint));
      const answer = await read();
      if (answer || !flying) return answer;
    }
  } catch {
    /* fails open */
  }
  return null;
}
