/**
 * A FAIR ALTERNATIVE.
 *
 * A cheaper listing that is used, sold out, badly reviewed, or weeks slower is
 * not a better deal, and must never be the reason a shop is called BUSTED.
 * This runs src/lib/offer-facts.ts on the shapes providers and shop pages
 * really send, then the whole engine on scans where the cheapest listing is
 * one of those, with every outside service stubbed. No network, no cost.
 *
 *   node --experimental-strip-types --no-warnings scripts/check-fair-offer.mjs
 */
import { loadEngine, localModule } from "./lib/engine.mjs";

let failures = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? `\n        ${typeof detail === "string" ? detail : JSON.stringify(detail)}` : ""}`);
  if (!ok) failures++;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const section = (t) => console.log(`\n── ${t} ──`);
console.error = () => {};

const facts = await import(localModule("offer-facts"));

section("WHAT A SEARCH ROW SAYS ABOUT BUYING IT");
for (const [text, want] of [
  ["Free delivery", { deliveryFee: 0 }],
  ["+$4.99 delivery", { deliveryFee: 4.99 }],
  ["$4.99 delivery by Tue", { deliveryFee: 4.99 }],
  ["Free 3-day delivery", { deliveryDays: { min: 3, max: 3 }, deliveryFee: 0 }],
  ["10 to 20 days", { deliveryDays: { min: 10, max: 20 } }],
  ["Free delivery on orders over $35", {}],
  ["Free delivery on $50+", {}],
  ["Free with Prime", {}],
  ["$4.99 or $9.99 express", {}],
  ["\u20ac4,99 delivery", {}],
  ["", {}],
  ["Free delivery & 30-day returns", { deliveryFee: 0 }],
  ["Free 30-day returns", {}],
  ["Free 3-day delivery \u00b7 60-day returns", { deliveryDays: { min: 3, max: 3 }, deliveryFee: 0 }],
]) check(`"${text}" is ${JSON.stringify(want)}`, same(facts.readDelivery(text, "USD"), want), facts.readDelivery(text, "USD"));
check("a euro fee on a euro listing is read", facts.readDelivery("\u20ac4,99 delivery", "EUR").deliveryFee === 4.99);
for (const t of ["Star Projector (Used)", "Pre-Owned Star Projector", "Apple Watch Renewed", "Open Box: LED lamp", "Star Projector - used"]) check(`"${t}" is not new`, facts.saysUsed(t));
for (const t of ["Lamp used by professionals", "Star Projector, new", "Reused Glass Vase", "Most used blender 2026"]) check(`"${t}" is not called used`, !facts.saysUsed(t));
check("a search row's stars are the product's, not this shop's, and are not read", same(facts.factsFromRow({ rating: 2.1, ratingCount: "1,204" }), {}));
check("2.9 from 5 buyers is not a warning, from 50 it is",
  !facts.poorlyReviewed({ rating: 2.9, reviews: 5 }) && facts.poorlyReviewed({ rating: 2.9, reviews: 50 }));

section("WHAT A SHOP'S OWN PAGE SAYS");
const ld = (node) => `<html><head><script type="application/ld+json">${JSON.stringify(node)}</script></head></html>`;
const offer = (over = {}) => ({ "@type": "Offer", price: "34.00", priceCurrency: "USD", ...over });
const product = (offers, more = {}) => ld({ "@type": "Product", name: "Star Projector", offers, ...more });
const terms = {
  shippingDetails: {
    shippingRate: { value: 0, currency: "USD" }, shippingDestination: { addressCountry: "US" },
    deliveryTime: { handlingTime: { minValue: 1, maxValue: 2, unitCode: "DAY" }, transitTime: { minValue: 3, maxValue: 5, unitCode: "DAY" } },
  },
  hasMerchantReturnPolicy: { merchantReturnDays: 30, returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow" },
};
{
  const { facts: f, prices, currency } = facts.offerFromPage(product(offer({ ...terms, availability: "https://schema.org/InStock", itemCondition: "https://schema.org/NewCondition" }), { aggregateRating: { ratingValue: "9.2", bestRating: 10, reviewCount: 88 } }));
  check("price, stock, condition, delivery, returns and rating are read",
    same(prices, [34]) && currency === "USD" && f.inStock && f.isNew && f.deliveryFee === 0 && same(f.deliveryDays, { min: 4, max: 7 }) && f.returnDays === 30 && f.rating === 4.6 && f.reviews === 88, { f, prices });
}
check("sold out is read", facts.offerFromPage(product(offer({ availability: "http://schema.org/OutOfStock" }))).facts.inStock === false);
check("one size left in stock is in stock", facts.offerFromPage(product([offer({ availability: "OutOfStock" }), offer({ availability: "InStock" })])).facts.inStock === true);
check("refurbished is read", facts.offerFromPage(product(offer({ itemCondition: "https://schema.org/RefurbishedCondition" }))).facts.isNew === false);
check("no returns is read", facts.offerFromPage(product(offer({ hasMerchantReturnPolicy: { returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted" } }))).facts.returnDays === 0);
check("another country's delivery is not this one's", facts.offerFromPage(product(offer({ shippingDetails: { ...terms.shippingDetails, shippingDestination: { addressCountry: "DE" } } }))).facts.deliveryFee === undefined);
check("a page with no product data says nothing", same(facts.offerFromPage("<html>hello</html>"), { facts: {}, prices: [], currency: "" }));
check("broken data says nothing", same(facts.offerFromPage('<script type="application/ld+json">{oops</script>').facts, {}));

section("WHAT THE DIFFERENCE BUYS");
check("a missing fact is never held against either shop",
  facts.clearlyWorse({ deliveryDays: { min: 2, max: 4 }, returnDays: 30 }, {}) === null && facts.clearlyWorse(undefined, { returnDays: 0 }) === null);
check("weeks slower is a worse deal", !!facts.clearlyWorse({ deliveryDays: { min: 2, max: 4 } }, { deliveryDays: { min: 18, max: 30 } }));
check("a few days slower is not", facts.clearlyWorse({ deliveryDays: { min: 2, max: 4 } }, { deliveryDays: { min: 6, max: 12 } }) === null);
check("no returns against 30 days is a worse deal", !!facts.clearlyWorse({ returnDays: 30 }, { returnDays: 0 }));
{
  const rows = facts.compareOffers({ deliveryFee: 0, deliveryDays: { min: 2, max: 4 }, returnDays: 30 }, { deliveryFee: 5, deliveryDays: { min: 10, max: 14 } });
  check("the rows say what is known, and what is not stated",
    rows.length === 2 && rows[0].asking === "Free, 2 to 4 days" && rows[0].found === "$5.00 included, 10 to 14 days" && rows[0].better === "asking" && rows[1].found === "Not stated" && rows[1].better === null, rows);
}

{
  const buys = (a, b) => facts.whatItBuys(facts.compareOffers(a, b));
  const days = { min: 3, max: 5 };
  check("free against $9.99, in the same days, is better delivery", /^It buys better delivery/.test(buys({ deliveryFee: 0, deliveryDays: days }, { deliveryFee: 9.99, deliveryDays: days })));
  check("faster but dearer to ship is neither", /One shop is faster/.test(buys({ deliveryFee: 9.99, deliveryDays: { min: 1, max: 2 } }, { deliveryFee: 0, deliveryDays: days })));
  check("the same delivery, with returns stated by one, is not \"the same\"", !/promise the same/.test(buys({ deliveryFee: 0, returnDays: 30 }, { deliveryFee: 0 })));
  check("two shops that state different things have both said something", !/Only one of them/.test(buys({ deliveryFee: 0 }, { deliveryDays: days })));
  check("one silent shop is called that", /^Only one of them says/.test(buys({ returnDays: 30 }, undefined)));
}

// ════════════════════════════════════════════════════════════════
// The engine, end to end: a link scan of a shop asking $60.
// ════════════════════════════════════════════════════════════════
Object.assign(process.env, {
  ANTHROPIC_API_KEY: "test", SERPAPI_KEY: "test", SERPER_API_KEY: "test", BLOB_READ_WRITE_TOKEN: "test",
  UPSTASH_REDIS_REST_URL: "https://redis.test", UPSTASH_REDIS_REST_TOKEN: "test",
});
const store = new Map();
const json = (obj) => new Response(JSON.stringify(obj), { status: 200, headers: { "content-type": "application/json" } });
const page = (body, status = 200) => new Response(body, { status, headers: { "content-type": "text/html" } });
const reply = (text) => json({ stop_reason: "end_turn", content: [{ type: "text", text }] });
const redis = ([cmd, key, ...rest]) => {
  const c = String(cmd).toUpperCase();
  if (c === "GET") return store.has(key) ? Buffer.from(store.get(key)).toString("base64") : null;
  if (c === "SET") { store.set(key, String(rest[0])); return "T0s="; }
  return c === "INCRBYFLOAT" ? "MA==" : 1;
};
let scene = {};
const shopPage = (over = {}) => product({ ...offer({ price: "60.00", ...over }) }, { image: "https://img.test/lamp" });
globalThis.fetch = async (input, init = {}) => {
  const url = String(input?.url || input);
  if (url.startsWith("https://redis.test")) {
    const body = JSON.parse(init.body || "[]");
    return json(Array.isArray(body[0]) ? body.map((c) => ({ result: redis(c) })) : { result: redis(body) });
  }
  if (url.includes("currency-api")) return json({ date: "2026-10-01", usd: { usd: 1, eur: 0.9, gbp: 0.8 } });
  if (url.startsWith("https://img.test/")) return new Response(Buffer.from(url), { headers: { "content-type": "image/jpeg" } });
  if (url.startsWith("https://asking.test/")) return page(shopPage(scene.asking));
  const seller = /^https:\/\/(\w+)\.test\//.exec(url)?.[1];
  if (seller && seller !== "blob") {
    const s = scene.listings.find((l) => l.at === seller);
    return s.gone ? page("gone", 404) : page(s.page ?? "<html></html>");
  }
  if (url === "https://api.anthropic.com/v1/messages") {
    const content = JSON.parse(init.body).messages[0].content;
    if (!JSON.stringify(content).includes("candidate product listing image")) return reply("star projector");
    const n = content.filter((b) => b.type === "image").length - 1;
    return reply(JSON.stringify(Array.from({ length: n }, (_, i) => ({ candidate: i + 1, match: "exact", tie: "part", why: "same projector" }))));
  }
  if (url === "https://google.serper.dev/lens") {
    return json({ credits: 3, organic: scene.listings.map((l) => ({ title: "Star Projector", link: `https://${l.at}.test/p/star`, thumbnailUrl: `https://img.test/${l.at}`, source: l.at, price: l.price, ...l.row })) });
  }
  if (url.startsWith("https://google.serper.dev/")) return json({ organic: [], shopping: [], credits: 1 });
  if (url.startsWith("https://serpapi.com/account.json")) return json({ total_searches_left: 200 });
  if (url.startsWith("https://serpapi.com/search.json")) return json({ visual_matches: [], organic_results: [], shopping_results: [] });
  throw new Error(`unmocked fetch: ${url}`);
};
(await import(localModule("net-guard"))).setResolverForChecks(async () => [{ address: "93.184.216.34" }]);
const engine = await loadEngine(undefined, "fair");
const fx = await import(localModule("fx"));
async function scan(listings, asking, intent = "verdict") {
  scene = { listings, asking };
  store.clear(); fx.resetRatesMemo();
  return engine.scanProductUrl("https://asking.test/p/star", "us", intent);
}
const poor = product(offer({ price: "20.00" }), { aggregateRating: { ratingValue: 2.1, reviewCount: 340 } });
const said = (r) => `${r.mode} ${r.analysis?.verdict} $${r.sourceProduct?.price} at ${r.sourceProduct?.platform}: ${r.priceNote}`;
const is = (r, mode, price, verdict) => r.mode === mode && r.sourceProduct.price === price && (!verdict || r.analysis.verdict === verdict);

section("THE ENGINE: WHICH LISTING MAY ACCUSE A SHOP");
{
  const r = await scan([{ at: "good", price: "$34.00", page: product(offer(terms)) }]);
  check("a fair one at $34 against $60 is a bust, with its terms shown", is(r, "VERDICT", 34, "HIGH_MARKUP") && r.offers.found.returnDays === 30 && !r.priceNote, said(r));
}
{
  const r = await scan([{ at: "good", price: "$34.00", row: { delivery: "+$6.00 delivery" } }]);
  check("a stated delivery fee is part of the price: $34 + $6 is $40", is(r, "VERDICT", 40), said(r));
}
{
  const r = await scan([{ at: "good", price: "$34.00", page: product(offer({ price: "39.00" })) }]);
  check("the shop's page says $39 now, so $39 it is", is(r, "VERDICT", 39), said(r));
}
{
  const r = await scan([{ at: "good", price: "$34.00", page: product([offer({ price: "20.00" }), offer({ price: "80.00" })]) }]);
  check("a page with several prices does not overrule the search", is(r, "VERDICT", 34), said(r));
}
for (const [what, bad] of [
  ["used", { row: { title: "Star Projector (Used)" } }], ["badly reviewed on its page", { page: poor }],
  ["sold out on its page", { page: product(offer({ price: "20.00", availability: "OutOfStock" })) }], ["gone", { gone: true }],
]) {
  const r = await scan([{ at: "bad", price: "$20.00", ...bad }, { at: "good", price: "$34.00" }]);
  check(`the cheapest is ${what}: the verdict rests on the next one, $34`, is(r, "VERDICT", 34, "HIGH_MARKUP") && r.sourceProduct.platform === "good" && r.sourceProduct.productUrl.includes("good.test"), said(r));
}
for (const [what, bad, says] of [
  ["sold out", { page: product(offer({ price: "20.00", availability: "SoldOut" })) }, /sold out/], ["badly reviewed", { page: poor }, /2\.1 out of 5/],
]) {
  const r = await scan([{ at: "bad", price: "$20.00", ...bad }]);
  check(`the only other listing is ${what}: no verdict, and the card says why`, r.mode === "FINDER" && r.analysis.verdict === "UNVERIFIED" && says.test(r.priceNote || ""), said(r));
}
{
  const slow = { shippingDetails: { shippingRate: { value: 0, currency: "USD" }, deliveryTime: { transitTime: { minValue: 20, maxValue: 35, unitCode: "DAY" } } } };
  const r = await scan([{ at: "good", price: "$34.00", page: product(offer(slow)) }], terms);
  check("cheaper but three weeks slower is a yellow card, never a red one", is(r, "VERDICT", 34, "OVERPRICED") && /slower/.test(r.priceNote || "") && r.offers.asking.returnDays === 30, said(r));
}
{
  const r = await scan([{ at: "good", price: "$75.00", gone: true }]);
  check("a dead listing that costs more is not called the cheaper one", r.mode === "FINDER" && r.priceNote === "The listing we found is sold out.", said(r));
}
{
  // Two countries' terms on one page: the buyer is where the price is.
  const ship = (country, value) => ({ shippingRate: { value, currency: "GBP" }, shippingDestination: { addressCountry: country } });
  const r = await scan([{ at: "good", price: "\u00a334.00" }], { priceCurrency: "GBP", shippingDetails: [ship("US", 25), ship("GB", 4)] });
  check("a British shop's delivery is its British one, in dollars", r.offers?.asking?.deliveryFee === 5, `${said(r)} ${JSON.stringify(r.offers)}`);
}
{
  const r = await scan([{ at: "bad", price: "$20.00", gone: true }, { at: "good", price: "$34.00" }], undefined, "finder");
  check("someone looking for the cheapest place is never sent to a dead page", is(r, "FINDER", 34), said(r));
}

console.log(`\n${failures === 0 ? "All fair-offer checks passed." : `${failures} FAILED`}`);
process.exit(failures === 0 ? 0 : 1);
