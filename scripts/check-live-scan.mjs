/**
 * THE LIVE SCAN SHOWS REAL WORK, AND ONLY WHAT MAY LEAVE THE SERVER.
 *
 * Runs the real scan route with the stream asked for, through the real
 * engine, and reads the stream back with the browser's own reader
 * (src/lib/live-client.ts). Asserts that:
 *   - the events describe the listings this scan really judged, in order;
 *   - no prompt, model name, cost, search query or free-text reason is in them;
 *   - the last line is the same answer a plain request gets;
 *   - refusals and evaluation scans stay ordinary JSON answers;
 *   - a scan that breaks after the stream opened still ends in its 502.
 * Then the pure parts: evidence totals, and the seller rules in seller.ts.
 *
 *   node --experimental-strip-types --no-warnings scripts/check-live-scan.mjs
 */
import { registerHooks } from "node:module";
import { importSrc, env, reset, redis, check, section, finish } from "./lib/harness.mjs";

// next/server's after() needs a running server; here it runs the work at once.
const NEXT_SERVER = new URL("../node_modules/next/server.js", import.meta.url).href;
const WITH_AFTER = `data:text/javascript,${encodeURIComponent(`
import * as real from ${JSON.stringify(NEXT_SERVER)};
export const NextRequest = real.NextRequest ?? real.default.NextRequest;
export const NextResponse = real.NextResponse ?? real.default.NextResponse;
export const after = (work) => { void (typeof work === "function" ? work() : work); };`)}`;
registerHooks({
  resolve: (specifier, context, next) => (specifier === "next/server" ? { url: WITH_AFTER, format: "module", shortCircuit: true } : next(specifier, context)),
});

const route = await importSrc("app/api/scan/route.ts");
const { NextRequest } = await import(NEXT_SERVER).then(m => m.NextRequest ? m : m.default);
const { fetchLive } = await importSrc("lib/live-client.ts");
const { liveEventOf, evidenceOf } = await importSrc("lib/live-events.ts");
const seller = await importSrc("lib/seller.ts");
const lib = await importSrc("lib/redis.ts");

const TOKEN = "live-operator-token-0123456789";
const IP = "198.51.100.44";
const SECRET_WHY = "GATE-FREE-TEXT-about-a-named-shop";
let gateDown = false;
const world = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  const url = typeof input === "string" ? input : String(input?.url || input);
  const reply = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json" } });
  if (url === "https://api.anthropic.com/v1/messages") {
    const prompt = JSON.stringify(JSON.parse(init.body).messages[0].content);
    const gate = prompt.includes("candidate product listing image");
    if (gate && gateDown) return reply({ type: "error", error: { type: "api_error", message: "down" } }, 500);
    const text = prompt.includes("Product intelligence scan")
      ? JSON.stringify({ productName: "ceramic table lamp", brand: "Lumo", visiblePrice: 60, currency: "USD", quantity: "", category: "home",
        platform: "instagram", storeName: "", visibleUrl: "", priceConfidence: "visible", imageQuality: "good" })
      : gate
        ? JSON.stringify([{ candidate: 1, match: "exact", tie: "logo", why: SECRET_WHY }, { candidate: 2, match: "different", tie: null, why: SECRET_WHY }])
        : "lumo ceramic table lamp";
    return reply({ stop_reason: "end_turn", usage: { input_tokens: 1000, output_tokens: 200 }, content: [{ type: "text", text }] });
  }
  if (url === "https://google.serper.dev/shopping") {
    return reply({ credits: 1, shopping: [
      { title: "Lumo Ceramic Table Lamp", source: "Shop", link: "https://shop.example/lamp", imageUrl: "https://images.example/lamp.jpg", price: "$20.00" },
      { title: "Lumo Ceramic Table Lamp Large", source: "Other", link: "https://other.example/lamp", imageUrl: "https://images.example/other.jpg", price: "$25.00" },
    ] });
  }
  if (url.startsWith("https://google.serper.dev/")) return reply({ organic: [], credits: 1 });
  if (url.startsWith("https://images.example/")) return new Response(Buffer.from(url), { status: 200, headers: { "content-type": "image/jpeg" } });
  if (/^https:\/\/(shop|other)\.example\//.test(url)) return new Response("<html></html>", { status: 200, headers: { "content-type": "text/html" } });
  if (url.includes("currency-api")) return reply({ date: "2026-10-01", usd: { usd: 1, eur: 0.9 } });
  return world(input, init);
};

/** One scan. With `events`, through the browser's reader; without, a plain request. */
async function scan(photo, { events, headers = {}, cookie = `bl_bid=${"ef".repeat(16)}` } = {}) {
  const form = new FormData();
  form.append("image", new Blob([Buffer.from(photo)], { type: "image/jpeg" }), "photo.jpg");
  form.append("intent", "verdict");
  let raw = null;
  const post = async (_url, init) => {
    const h = new Headers(init.headers);
    h.set("x-forwarded-for", IP);
    if (cookie) h.set("cookie", cookie);
    raw = await route.POST(new NextRequest("https://bustedlab.test/api/scan", { method: "POST", headers: h, body: init.body }));
    return raw;
  };
  const init = { method: "POST", body: form, headers };
  if (!events) {
    const res = await post("", init);
    return { raw, status: res.status, json: await res.json() };
  }
  const outer = globalThis.fetch;
  globalThis.fetch = (input, i) => (input === "/api/scan" ? post(input, i) : outer(input, i));
  try {
    const res = await fetchLive("/api/scan", init, e => events.push(e));
    return { raw, status: res.status, json: await res.json() };
  } finally {
    globalThis.fetch = outer;
  }
}
const live = { ANALYTICS_TOKEN: TOKEN, ANTHROPIC_API_KEY: "sk-ant-live-check", SERPER_API_KEY: "serper-live-check", SERPAPI_KEY: undefined, BLOB_READ_WRITE_TOKEN: undefined };

section("A SCAN, WATCHED");
{
  env(live); reset();
  const events = [];
  const res = await scan("LIVE-PHOTO", { events, cookie: "" });
  const kinds = events.map(e => e.t);
  check("the answer comes as a stream", (res.raw.headers.get("content-type") || "").startsWith("application/x-ndjson"), String(res.raw.headers.get("content-type")));
  check("which nothing on the way may hold back or keep", /no-store/.test(res.raw.headers.get("cache-control")) && /no-transform/.test(res.raw.headers.get("cache-control")));
  check("read first, then compared, then judged, then locked",
    kinds[0] === "read" && kinds.indexOf("compare") > 0 && kinds.indexOf("judged") > kinds.indexOf("compare") && kinds.at(-1) === "locked", kinds.join(" "));
  const read = events[0];
  check("the read is what the photo says", read.what === "ceramic table lamp" && read.price === 60 && read.currency === "USD", JSON.stringify(read));
  const compared = events.filter(e => e.t === "compare").flatMap(e => e.items);
  const judged = events.filter(e => e.t === "judged").flatMap(e => e.items);
  check("the listings judged are the listings compared", judged.length > 0 && judged.every(j => compared.some(c => c.id === j.id)), JSON.stringify({ compared, judged }));
  check("the match is named by its tie, the other ruled out",
    judged.some(j => j.verdict === "same" && j.why === "Same logo") && judged.some(j => j.verdict === "no"), JSON.stringify(judged));
  check("pictures go through this site's signed proxy", compared.length > 0 && compared.every(c => c.img === "" || c.img.startsWith("/")), JSON.stringify(compared));
  const text = JSON.stringify(events);
  check("no model name, cost, prompt, key or free-text reason leaves the server",
    !/claude|sonnet|opus|costusd|cost|token|prompt|serper|serpapi|sk-ant|intelligence scan/i.test(text) && !text.includes(SECRET_WHY), text.slice(0, 600));
  check("a browser without an id is given one", /bl_bid=/.test(res.raw.headers.getSetCookie().join(";")));
  check("the answer is the verdict", res.status === 200 && res.json.found && res.json.mode === "VERDICT" && res.json.sourceProduct.price === 20, JSON.stringify(res.json).slice(0, 300));
  const ev = res.json.evidence;
  check("with the evidence for it: both compared, one ruled out, the logo as the tie",
    ev?.compared === 2 && ev?.ruledOut === 1 && ev?.tie === "Same logo" && ev?.rejected?.length === 1, JSON.stringify(ev));
  check("and no free-text reason in that either", !JSON.stringify(res.json).includes(SECRET_WHY));

  env(live); reset();
  const plain = await scan("LIVE-PHOTO");
  const shape = o => JSON.stringify(Object.keys(o).sort());
  check("a plain request gets the same answer as ordinary JSON",
    (plain.raw.headers.get("content-type") || "").startsWith("application/json") && shape(plain.json) === shape(res.json) &&
    JSON.stringify(plain.json.analysis) === JSON.stringify(res.json.analysis) && plain.json.sourceProduct.productUrl === res.json.sourceProduct.productUrl,
    `${shape(plain.json)} vs ${shape(res.json)}`);

  const again = [];
  const cached = await scan("LIVE-PHOTO", { events: again });
  check("the same photo again is an ordinary answer from the cache, with nothing to watch",
    (cached.raw.headers.get("content-type") || "").startsWith("application/json") && again.length === 0 && cached.json.found, `${again.length} events`);
  check("which still carries its evidence", cached.json.evidence?.compared === 2, JSON.stringify(cached.json.evidence));
}

section("WHAT IS NOT STREAMED");
{
  env(live); reset();
  for (let i = 0; i < lib.FREE_SCANS_PER_DAY; i++) { await lib.incrementScanCount(IP); await lib.incrementScanCount(`browser:${"ef".repeat(16)}`); }
  const events = [];
  const refused = await scan("LIVE-PHOTO-2", { events });
  check("the paywall keeps its own status and body", refused.status === 429 && refused.json.error === "scan_limit_reached" && events.length === 0,
    `${refused.status} ${JSON.stringify(refused.json).slice(0, 120)}`);
  const evaluated = await scan("LIVE-PHOTO-3", { events, headers: { authorization: `Bearer ${TOKEN}`, "x-bustedlab-eval": "1" } });
  check("an evaluation scan is answered in one piece", (evaluated.raw.headers.get("content-type") || "").startsWith("application/json") && events.length === 0 && !!evaluated.json.evaluation);
}

section("A SCAN THAT BREAKS HALFWAY");
{
  env(live); reset();
  gateDown = true;
  const events = [];
  const res = await scan("LIVE-PHOTO-4", { events });
  gateDown = false;
  check("still ends in its own 502, after the events it did have", events[0]?.t === "read" && res.status === 502 && res.json.error === "scan_incomplete",
    `${res.status} ${events.map(e => e.t).join(" ")} ${JSON.stringify(res.json).slice(0, 160)}`);
  check("listings no model could judge are not called ruled out",
    events.filter(e => e.t === "judged").flatMap(e => e.items).every(i => i.verdict === "skip" && i.why === ""), JSON.stringify(events.filter(e => e.t === "judged")));
  check("and nothing is locked", !events.some(e => e.t === "locked"));
  check("and no free scan is used", !redis.peek("stat:scan_completed:total"));

  const outer = globalThis.fetch;
  globalThis.fetch = async () => new Response('{"t":"read","what":"x"}\n{"t":"fou', { status: 200, headers: { "content-type": "application/x-ndjson" } });
  const threw = await fetchLive("/api/scan", {}, () => {}).then(() => false, () => true);
  globalThis.fetch = outer;
  check("a connection cut mid-scan is an error, not an empty answer", threw);
}

section("WHAT EACH STEP BECOMES");
{
  const sign = url => `/signed?${url.length}`;
  const listing = (n, extra = {}) => ({ title: `L${n}`, link: `https://www.shop${n}.example/p`, image: `https://i.example/${n}.jpg`, source: `Shop ${n}`, ...extra });
  const found = liveEventOf({ step: "lens", candidates: 40, sites: 23, top: Array.from({ length: 20 }, (_, i) => listing(i)) }, sign);
  check("a search shows its real totals and at most 12 pictures", found.listings === 40 && found.sites === 23 && found.items.length === 12 && found.items[0].site === "shop0.example");
  check("a search that found nothing shows nothing", liveEventOf({ step: "lens", candidates: 0, top: [] }, sign) === null);
  check("internal steps stay internal", ["serpapi", "settled", "escalation", "pricing", "market", "plausibility", "store_label"].every(step => liveEventOf({ step }, sign) === null));
  const words = liveEventOf({ step: "gate", candidates: [
    listing(1, { match: "different", guard: "brand_veto" }), listing(2, { match: "similar", guard: "no_tie" }), listing(3, { match: "similar" }), listing(4, { match: "different" }), listing(5, { match: "likely", tie: "photo" }),
  ] }, sign).items.map(i => `${i.verdict}:${i.why}`);
  check("each reason is a fixed phrase", JSON.stringify(words) === JSON.stringify(["no:Different brand", "close:Looks alike, unproven", "close:Lookalike", "no:Not the same", "same:Same product photo"]), words.join(" | "));
  const twice = [1, 2].map(() => ({ step: "gate", candidates: [listing(1, { match: "different" }), listing(2, { match: "different", why: "verification unavailable" })] }));
  const totals = evidenceOf(twice, 4000, sign);
  check("a listing looked at twice counts once, and one nobody could judge not at all", totals.compared === 1 && totals.ruledOut === 1, JSON.stringify(totals));
  const branded = evidenceOf([
    { step: "gate", candidates: [listing(1, { match: "exact", tie: "photo" }), listing(2, { match: "exact", tie: "logo" })] },
    { step: "settled", confidence: "exact", ...listing(2) },
    { step: "identified", confidence: "exact", link: listing(1).link, image: listing(1).image },
  ], 4000, sign);
  check("the tie shown is the shown listing's own, not another confirmed one's", branded.tie === "Same product photo", JSON.stringify(branded));
  check("nothing judged, no evidence", evidenceOf([{ step: "lens", candidates: 9, top: [] }], 4000, sign) === null);
}

section("THE SELLER BEING JUDGED IS NOT ITS OWN SOURCE");
{
  const s = seller.sellerFrom("https://www.clockshop.co.uk/products/clock", "https://www.clockshop.co.uk/products/clock");
  check("a store address is a seller, subdomains included", s?.domain === "clockshop.co.uk" && seller.isSellersOwn({ title: "Clock", productUrl: "https://eu.clockshop.co.uk/x", source: "" }, s), JSON.stringify(s));
  check("a name that only starts the same is not", !seller.isSellersOwn({ title: "Clock", productUrl: "https://clockshop.co.uk.evil.example/x", source: "" }, s));
  check("a marketplace or a social app is not a seller", seller.sellerFrom("https://www.amazon.com/dp/1") === null && seller.sellerFrom("https://www.tiktok.com/@x") === null);
  const own = (address, name, source, url = "https://www.google.com/search?x") => seller.isSellersOwn({ title: "", source, productUrl: url }, seller.sellerFrom(address, undefined, name));
  const missed = [
    ["getflowlife.com", "", "Flowlife"], ["flowlife.com", "", "Flowlife US"], ["flowlife.com", "", "FlowLife Official Store"], ["shopnuvira.com", "", "Nuvira"],
    ["nuvira.nl", "", "Nuvira", "https://nuvira.com/p/1"], ["nuvira.com", "", "", "https://nuvira.myshopify.com/products/1"], ["nuvira.com", "", "eBay - nuvira"],
    ["", "Nuvira", "Nuvira"], ["", "@nuvira.official", "", "https://www.nuvira.com/p/1"], ["www.instagram.com", "Nuvira Shop", "nuvira.com"],
  ].filter(c => !own(...c));
  check("one shop is recognised however it is written", missed.length === 0, JSON.stringify(missed));
  const taken = [
    ["nuvira.com", "", "Walmart", "https://www.walmart.com/ip/1"], ["", "Amazon.com", "Amazon", "https://www.amazon.com/dp/1"], ["", "TikTok Shop", "TikTok"],
    ["", "", ""], ["homestore.com", "", "Home Depot", "https://www.homedepot.com/p/1"], ["nuvira.com", "", "eBay - gadgetking", "https://www.ebay.com/itm/1"],
  ].filter(c => own(...c));
  check("and a stranger is not taken for it", taken.length === 0, JSON.stringify(taken));
  const key = (source, productUrl) => seller.sellerKey({ title: "", source, productUrl });
  check("one shop counts as one seller", key("AliExpress", "https://www.aliexpress.com/item/1") === key("", "https://www.aliexpress.us/item/1")
    && key("Gadgets", "https://gadgets.com/p") === key("Gadgets", "https://www.google.com/x") && key("Amazon.com - Seller", "https://www.google.com/x") === key("", "https://www.amazon.com/dp/1")
    && key("", "https://www.google.com/x") === "");
  check("euros search the store's own country, else Germany; pounds the UK; a bare dollar the US",
    seller.marketFor("EUR", "https://shop.nl/x") === "nl" && seller.marketFor("EUR", "https://shop.com/x") === "de" && seller.marketFor("GBP") === "gb" && seller.marketFor("USD") === "us");
}

finish("live scan");
