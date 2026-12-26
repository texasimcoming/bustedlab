/**
 * THE VIRAL HOUR. A crowd arrives at once, wants free scans, and some of it
 * buys. This runs that hour against the real code in src/lib/free-fund.ts,
 * the real webhook and the real scan route, with an in-memory Upstash: a
 * limit has to hold however many people reach it in the same second, sales
 * have to open the door wider, and one product scanned by everybody has to
 * be paid for once. No network, no cost.
 *
 *   node --experimental-strip-types --no-warnings scripts/check-spike.mjs
 */
import { importSrc, env, reset, advance, call, redis, logs, check, section, finish, lemonSqueezyDelivery } from "./lib/harness.mjs";

env({ ANTHROPIC_API_KEY: undefined });
const fund = await importSrc("lib/free-fund.ts");
const budget = await importSrc("lib/model-budget.ts");
const lib = await importSrc("lib/redis.ts");
const webhook = await importSrc("app/api/webhook/route.ts");
const scanRoute = await importSrc("app/api/scan/route.ts");
const { GLOBAL_DAILY_CAP: CAP, FREE_SCANS_PER_SALE: PER_SALE, FUNDED_SCANS_PER_DAY: PER_DAY, FRESH_SCAN_USD } = fund;

const crowd = async (n) => (await Promise.all(Array.from({ length: n }, () => fund.takeFreeSlot()))).filter(Boolean);
const deliver = (options) => {
  const d = lemonSqueezyDelivery(options);
  return call(webhook.POST, "/api/webhook", { method: "POST", headers: d.headers, body: d.body });
};

section("A THOUSAND PEOPLE IN THE SAME SECOND");
reset();
let inside = await crowd(1000);
check(`exactly ${CAP} free scans run when nobody has bought`, inside.length === CAP && inside.every(s => s.from === "day"), String(inside.length));
check("and the next thousand get none", (await crowd(1000)).length === 0);
check("the count did not drift from people being turned away", (await fund.readFreeFund()).usedToday === CAP, JSON.stringify(await fund.readFreeFund()));

section("EVERY SALE OPENS THE DOOR WIDER");
await deliver({ email: "one@example.com", orderId: "1" });
await deliver({ email: "one@example.com", orderId: "1" }); // the provider's retry
check(`one sale puts ${PER_SALE} free scans in the fund, and its retry none`, (await fund.readFreeFund()).fundLeft === PER_SALE, JSON.stringify(await fund.readFreeFund()));
inside = await crowd(1000);
check("exactly those run, and the fund is empty again", inside.length === PER_SALE && inside.every(s => s.from === "fund") && (await fund.readFreeFund()).fundLeft === 0, String(inside.length));
await deliver({ email: "two@example.com", orderId: "2" });
await deliver({ email: "two@example.com", orderId: "2", event: "order_refunded" });
check("a refund takes its free scans back", (await crowd(100)).length === 0, JSON.stringify(await fund.readFreeFund()));

section("NO CEILING BUT THE SALES THEMSELVES");
reset();
for (let i = 0; i < 40; i++) await fund.fundFromSale();
check("forty sales in a day open every scan they paid for, the same day", PER_DAY === 0 && (await crowd(4000)).length === CAP + 40 * PER_SALE);
await fund.fundFromSale();
advance(86401 * 2);
check("what is left over is kept for the days after, not lost", (await fund.readFreeFund()).fundLeft === PER_SALE, JSON.stringify(await fund.readFreeFund()));
reset(); redis.down = true;
check("with Redis down no free scan runs", (await fund.takeFreeSlot().catch(() => "refused")) === "refused");

section("A PLACE COSTS WHAT ITS SCAN COST");
reset();
const [cheap] = await crowd(1);
await fund.settleFreeSlot(cheap, FRESH_SCAN_USD / 4);
check("a product already known uses a part of a place", (await fund.readFreeFund()).usedToday === 0.3, JSON.stringify(await fund.readFreeFund()));
reset();
for (let i = 0; i < 3; i++) await fund.settleFreeSlot((await crowd(1))[0], [0, null, 1][i]);
check("one that spent nothing gives it back; one of unknown or high cost keeps exactly one", (await fund.readFreeFund()).usedToday === 2, JSON.stringify(await fund.readFreeFund()));

section("THE ENGINE STAYS AT FULL STRENGTH WHILE SALES PAY FOR IT");
reset();
const mode = () => { budget.resetSpendModeCache(); return budget.currentSpendMode(); };
await budget.recordModelSpend(budget.DAILY_MODEL_BUDGET_USD + 0.5);
check("past the day's budget the engine saves money", (await mode()) === "degraded");
await fund.fundFromSale();
check("a sale the same day pays for full strength again", (await mode()) === "full");

section("ONE PRODUCT, EVERYBODY AT ONCE");
reset();
const URL_SCANNED = "https://shop.example/lamp";
const print = `${lib.fingerprintUrl(URL_SCANNED)}:verdict`;
check("the first person runs the scan and the second waits", (await fund.startFlight(print)) && !(await fund.startFlight(print)));
const ANSWER = {
  found: true, mode: "FINDER", matchConfidence: "exact", engineUsed: "check", category: "home",
  analysis: { verdict: "UNVERIFIED", retailEstimate: 0, markup: 0, savings: 0, confidence: "high" },
  sourceProduct: { title: "Lamp", price: 34, platform: "Shop", productUrl: "https://other.example/lamp", imageUrl: "" },
};
const people = Array.from({ length: 25 }, (_, i) => call(scanRoute.POST, "/api/scan", {
  method: "POST", body: JSON.stringify({ url: URL_SCANNED, intent: "verdict" }),
  headers: { "content-type": "application/json", "x-forwarded-for": `203.0.113.${i}` }, cookies: { bl_bid: String(i).padStart(32, "0") },
}).catch(e => ({ status: 0, text: String(e) })));
await new Promise(r => setTimeout(r, 300));
await lib.setCachedScan(print, ANSWER);
await fund.endFlight(print);
const answers = await Promise.all(people);
// Outside Next the route cannot count a finished scan (after() needs a
// request), so it stops there: with the kept answer already in its hands.
const stoppedAfterAnswer = logs.errors.filter(e => /`after`|after was called/.test(e)).length;
check("twenty-five people waiting on it take no free place and start no scan of their own", (await fund.readFreeFund()).usedToday === 0 && !redis.keys().some(k => k.startsWith("scan:flight")) && stoppedAfterAnswer === answers.length, `${stoppedAfterAnswer} ${logs.errors[0]?.slice(0, 200)}`);
check("a scan that ended without an answer lets the next one try", (await fund.awaitFlight("img:none", async () => null, 5)) === null && (await fund.startFlight("img:none")));

finish("spike");
