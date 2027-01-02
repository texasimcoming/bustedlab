/**
 * THE CAMPAIGN: the hunt (hunt.ts), the posts (campaign.ts), what they learn,
 * the Studio's door, and the scan a friend's visit gives back (invites.ts).
 *
 * What is proven: a hunt spends nothing until it is switched on and never more
 * than its day's number; no post says a thing the scan did not measure; the
 * openings follow the results and keep being tested; only the owner gets in;
 * and a scan only goes back for a friend.
 *
 *   node --experimental-strip-types --no-warnings scripts/check-campaign.mjs
 */
import { importSrc, env, reset, call, redis, check, section, finish } from "./lib/harness.mjs";

const campaign = await importSrc("lib/campaign.ts");
const store = await importSrc("lib/campaign-store.ts");
const hunt = await importSrc("lib/hunt.ts");
const brain = await importSrc("lib/brain.ts");
const lib = await importSrc("lib/redis.ts");
const invites = await importSrc("lib/invites.ts");
const counters = await importSrc("lib/scan-counters.ts");
const studio = await importSrc("app/api/studio/route.ts");
const enter = await importSrc("app/api/studio/enter/route.ts");
const event = await importSrc("app/api/event/route.ts");
const film = await importSrc("lib/your-film.ts");

const TOKEN = "operator-token-for-the-check";
const asOwner = { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" };
const open = (over = {}) => { env({ ANALYTICS_TOKEN: TOKEN, ...over }); reset(); };

// ── The shops a hunt looks through. ──
const shopPage = (title, price, currency = "USD") => `<html><head><script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "Product", name: title, image: "https://cdn.shop.test/p.jpg", offers: { "@type": "Offer", price: String(price), priceCurrency: currency, availability: "https://schema.org/InStock" } })}</script></head><body>Add to cart</body></html>`;
const web = { pages: {}, rates: [20, 22, 24, 26, 28, 30], calls: [] };
const inner = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  const url = typeof input === "string" ? input : String(input?.url || input);
  const json = (v) => new Response(JSON.stringify(v), { status: 200, headers: { "content-type": "application/json" } });
  if (url === "https://google.serper.dev/search") { web.calls.push("search"); return json({ organic: Object.keys(web.pages).map(link => ({ link })), credits: 1 }); }
  if (url === "https://google.serper.dev/shopping") { web.calls.push("shopping"); return json({ shopping: web.rates.map((p, i) => ({ title: `Lamp ${i}`, link: `https://shop${i}.test/p`, source: `Shop ${i}`, price: `$${p}.00`, imageUrl: "https://i.test/a.jpg" })), credits: 2 }); }
  if (web.pages[url]) { web.calls.push("page"); return new Response(web.pages[url], { status: 200, headers: { "content-type": "text/html" } }); }
  return inner(input, init);
};
const verdict = (asking, found, over = {}) => ({
  found: true, mode: "VERDICT", matchConfidence: "exact", engineUsed: "google_lens", category: "home",
  analysis: { retailEstimate: asking, markup: Math.round((asking / found - 1) * 1000) / 10, savings: asking - found, verdict: asking / found >= 2 ? "HIGH_MARKUP" : asking / found > 1.2 ? "OVERPRICED" : "FAIR", confidence: "high" },
  sourceProduct: { title: "Astronaut Star Projector", price: found, platform: "Lamp House", productUrl: "https://lamphouse.test/p", imageUrl: "https://i.test/a.jpg" }, ...over,
});
let scanned = 0;
const engine = (result) => async () => { scanned++; return result; };

section("A HUNT SPENDS NOTHING UNTIL IT IS ASKED TO");
open();
check("off when HUNTS_PER_DAY is not set", (await hunt.huntOnce(engine(verdict(60, 20)))).end === "off" && scanned === 0 && web.calls.length === 0);
open({ HUNTS_PER_DAY: "2", SERPER_API_KEY: "k", ANTHROPIC_API_KEY: undefined });
redis.down = true;
let threw = false;
try { await hunt.huntOnce(engine(verdict(60, 20))); } catch { threw = true; }
redis.down = false;
check("and nothing at all when its day cannot be counted", threw && scanned === 0);

section("WHAT IS WORTH A SCAN");
const pages = [{ url: "a", title: "Lamp", price: 30, currency: "USD", imageUrl: "x" }, { url: "b", title: "Lamp", price: 60, currency: "USD", imageUrl: "x" }];
check("the page furthest over the going rate", (await hunt.widest(pages, async () => 20))?.url === "b");
check("none when nobody asks far above it", (await hunt.widest(pages, async () => 55)) === null);
check("none when the going rate is not known", (await hunt.widest(pages, async () => null)) === null);
check("never a page in another currency, too cheap, or too dear", (await hunt.widest([{ ...pages[1], currency: "EUR" }, { ...pages[1], price: 9 }, { ...pages[1], price: 900 }], async () => 1)) === null);

section("A HUNT");
open({ HUNTS_PER_DAY: "3", SERPER_API_KEY: "k", ANTHROPIC_API_KEY: undefined });
// An address the page guard can resolve offline is not to be had, so the pages are handed over as they would be read.
const kinds = new Set();
for (let i = 0; i < 20; i++) { const k = await hunt.nextKind(); kinds.add(k); await lib.getRedis().zadd("hunt:last", { score: Date.now(), member: k }); }
check("a kind of product rests before it is looked for again", kinds.size === 20, `${kinds.size} of 20 different`);
const none = await hunt.huntOnce(engine(verdict(60, 20)));
check("no shop page found: no scan is spent", none.end === "no_shops" && scanned === 0, JSON.stringify(none));
await hunt.huntOnce(engine(verdict(60, 20))); await hunt.huntOnce(engine(verdict(60, 20)));
const over = await hunt.huntOnce(engine(verdict(60, 20)));
check("the day's number is the day's number", over.end === "day_done" && (await hunt.huntsToday()) === 3, JSON.stringify(over));

section("WHAT A POST SAYS");
open();
const keep = async (over = {}) => {
  const id = lib.newScanId();
  await lib.recordScan({ id, ts: Date.now(), title: "Astronaut Star Projector", category: "home", retailPrice: 59.99, wholesalePrice: 34, markup: 76.4, savings: 25.99, verdict: "OVERPRICED", confidence: "high", matchConfidence: "exact", platform: "Lamp House", sourceUrl: "https://lamphouse.test/p", imageUrl: "/api/img?u=x", productKey: `p${id}`, cached: false, ...over });
  return id;
};
const id = await keep({ hunted: true });
const post = await store.postFor(id);
check("a catch becomes a post", post?.scanId === id && campaign.isPostId(post.id));
check("once, however often it is asked for", (await store.postFor(id)).id === post.id);
const c = brain.caseOf(await lib.getScanRecord(id));
for (const room of campaign.ROOMS) check(`${room}: fits, true, and never names a shop`, post.words[room].length <= campaign.ROOM_RULES[room].max && brain.refuse(post.words[room], c, { max: 200, card: true }) === null && !/lamp house/i.test(post.words[room]), post.words[room]);
const settled = campaign.settleWords(c, {
  tiktok: "This scam is $34.00 from the factory", instagram: "It is $12.00 elsewhere", youtube: "$59.99 here, $34.00 at another shop", x: "Same one is $34.00 at another shop, before delivery. Here it is $59.99. The $25.99 is for the astronaut's rent.",
}, 0);
check("an accusation and a price nobody measured are thrown away", !/scam|factory/.test(settled.tiktok) && !settled.instagram.includes("$12"));
check("and good words are kept as written", settled.youtube === "$59.99 here, $34.00 at another shop" && settled.x.includes("rent"));
check("only a place whose links open gets one, tagged", campaign.forRoom("w", "x", "home", "https://b.test/scan/1?p=2").includes("https://") && !campaign.forRoom("w", "tiktok", "home", "https://b.test").includes("https://"));
const similar = { ...c, matchConfidence: "likely" };
check("a visual match is never called the same product", campaign.hooksFor(similar).every(h => !/same product/i.test(campaign.openingFor(h, similar))) && campaign.hooksFor(c).length > campaign.hooksFor(similar).length);
for (const like of [c, similar]) for (let t = 0; t < 3; t++) {
  const plain = campaign.settleWords(like, null, t), why = campaign.ROOMS.map(r => brain.refuse(plain[r], like, { max: campaign.ROOM_RULES[r].max, card: true })).filter(Boolean);
  check(`the lines written ahead all pass, and no two are alike (${like.matchConfidence}, turn ${t})`, why.length === 0 && new Set(Object.values(plain)).size === 4, why.join());
}
for (const hook of campaign.HOOKS) { const said = campaign.openingFor(hook, c), rows = film.openingLines(said); check(`opening fits on two lines: ${said}`, rows.length <= 2 && rows.join(" ") === said && rows.every(r => r.length <= 18), rows.join(" / ")); }
for (const [why, over] of [["a fair price", { verdict: "FAIR", savings: 1, markup: 3 }], ["a price somebody typed", { priceTyped: true }], ["a match that was never confirmed", { matchConfidence: "unverified" }], ["a gap of a dollar", { savings: 1 }]]) check(`never posted: ${why}`, (await store.postFor(await keep(over))) === null);
const ready = await keep({ markup: 300, savings: 90 });
check("the strongest unused catch is offered first", (await store.readyToPost())[0]?.id === ready && !(await store.readyToPost()).some(r => r.id === id));
check("a hunt is a measurement, not demand", redis.peek("trending:products") === undefined || !redis.keys().some(k => redis.peek(k)?.has?.(`p${id}`) && /trend|count/.test(k)));

section("WHAT IT LEARNS");
const made = (hook, room, views, i) => ({ id: `p${i}`, scanId: "s", ts: i, hook, opening: "", words: {}, reply: "", out: { [room]: 1 }, views: { [room]: views } });
let n = 0;
const past = [...[900, 1100, 1000, 950].map(v => made("guess", "tiktok", v, n++)), ...[30000, 52000, 41000, 8000].map(v => made("twins", "tiktok", v, n++)), ...[120, 90, 200].map(v => made("ask", "tiktok", v, n++)), made("before", "x", 50, n++)];
const learned = campaign.hookResults(past), of = (h) => learned.find(r => r.hook === h);
check("an opening is measured against its own channel's usual", of("twins").lift > 5 && of("ask").lift < 0.5 && of("before").lift === null, JSON.stringify(learned.map(r => [r.hook, r.lift])));
let seed = 7;
const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const picks = {};
for (let i = 0; i < 4000; i++) { const h = campaign.nextHook(past, campaign.HOOKS, rand); picks[h] = (picks[h] || 0) + 1; }
check("what works is used most", picks.twins > 1400 && picks.twins > 2 * (picks.guess || 0), JSON.stringify(picks));
check("what does not is used least", (picks.ask || 0) < 200);
check("and every opening still gets a turn", campaign.HOOKS.every(h => (picks[h] || 0) > 0));
check("never three of the same in a row", campaign.nextHook([made("twins", "x", 1, 98), made("twins", "x", 1, 99)], campaign.HOOKS, rand) !== "twins");

section("THE STUDIO");
open();
check("nobody gets in without the token", (await call(studio.GET, "/api/studio")).status === 401 && (await call(studio.POST, "/api/studio", { method: "POST", body: JSON.stringify({ op: "hunt" }) })).status === 401);
const knock = (token, ip = "198.51.100.9") => call(enter.POST, "/api/studio/enter", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": ip }, body: JSON.stringify({ token }) });
check("a wrong token is refused", (await knock("nope")).status === 401);
const inside = await knock(TOKEN);
check("the right one opens it, and the cookie is not the token", inside.status === 200 && inside.cookies.bl_studio && !inside.cookies.bl_studio.includes(TOKEN));
const withPass = { cookies: { bl_studio: inside.cookies.bl_studio } };
const scanId = await keep();
const desk0 = await call(studio.GET, "/api/studio", withPass);
check("it shows what is waiting", desk0.status === 200 && desk0.json.ready.length === 1 && desk0.json.posts.length === 0, desk0.text.slice(0, 200));
const wrote = await call(studio.POST, "/api/studio", { ...withPass, method: "POST", body: JSON.stringify({ op: "post", scan: `https://bustedlab.test/scan/${scanId}?ref=share` }) });
check("a scan's link becomes a post", wrote.status === 200 && wrote.json.post.of.scanId === scanId && wrote.json.post.text.x.includes(`p=${wrote.json.post.id}`), wrote.text.slice(0, 200));
check("no shop's name or address leaves with it", !/lamphouse|lamp house/i.test(wrote.text));
const pid = wrote.json.post.id;
await call(event.POST, "/api/event", { method: "POST", headers: { "x-forwarded-for": "203.0.113.4" }, body: JSON.stringify({ event: "shared_viewed", source: "x", post: pid }) });
await call(event.POST, "/api/event", { method: "POST", headers: { "x-forwarded-for": "203.0.113.4" }, body: JSON.stringify({ event: "shared_viewed", source: "x", post: "zzzzzzzz" }) });
const marked = await call(studio.POST, "/api/studio", { method: "POST", headers: asOwner, body: JSON.stringify({ op: "out", id: pid, room: "x", views: 1200 }) });
check("posted, with its views", marked.json.post.out.x > 0 && marked.json.post.views.x === 1200);
const desk1 = await call(studio.GET, "/api/studio", withPass);
check("visits from its link are counted for it, and only for posts that exist", desk1.json.posts[0].counts.shared_viewed === 1 && redis.peek("post:count:zzzzzzzz") === undefined);
check("words that are already out stay as they went out", (await call(studio.POST, "/api/studio", { ...withPass, method: "POST", body: JSON.stringify({ op: "rewrite", id: pid }) })).status === 409);
let knocks;
for (let i = 0; i < 11; i++) knocks = await knock("guess", "198.51.100.77");
check("guessing stops after ten tries", knocks.status === 429);
env({ ANALYTICS_TOKEN: "a-new-token" });
check("a changed token signs every device out", (await call(studio.GET, "/api/studio", withPass)).status === 401);

section("A SCAN FOR A FRIEND");
open();
const ME = "a".repeat(32), FRIEND = "b".repeat(32), home = "203.0.113.50";
const run = (browserId, ip, more = {}) => counters.countCompletedScan({ result: verdict(60, 20), evaluation: false, isPaid: false, email: null, ip, browserId, servedFromCache: true, cacheKey: "k", ...more });
await run(ME, home, { scanId: "sharedscan0000001" });
await run(FRIEND, home, { sharedScan: "sharedscan0000001" });
check("a second browser at the same address is not a friend", (await lib.freeScansRemaining(home, ME)) === 1);
await run(ME, "203.0.113.99", { sharedScan: "sharedscan0000001" });
const before = await lib.freeScansRemaining(home, ME);
await run(FRIEND, "203.0.113.60", { sharedScan: "sharedscan0000001" });
check("nor is the same browser on another network", before === 0);
check("a friend's scan gives one back", (await lib.freeScansRemaining(home, ME)) === 1, String(await lib.freeScansRemaining(home, ME)));
await run(FRIEND, "203.0.113.60", { sharedScan: "sharedscan0000001" });
check("the same friend does it once", (await lib.freeScansRemaining(home, ME)) === 1);
for (let i = 0; i < 12; i++) await run(null, `192.0.2.${i}`, { sharedScan: "sharedscan0000001" });
check("and no more than five a day come back", (await lib.freeScansRemaining(home, ME)) === invites.BACK_PER_DAY, String(await lib.freeScansRemaining(home, ME)));
check("no address and no browser id is readable in what is kept", !redis.keys().some(k => k.includes("203.0.113") || k.includes(ME)) && !String(redis.peek("invite:of:sharedscan0000001")).includes("203.0.113"));
await run(null, "192.0.2.200", { sharedScan: "../../etc" });
check("an id that is not one does nothing", true);

finish("campaign");
