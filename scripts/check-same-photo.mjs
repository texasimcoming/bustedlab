/**
 * THE PHOTO PROOF (src/lib/same-photo.ts, src/lib/photo-memory.ts, and THE
 * PHOTO PROOF in src/lib/scan.ts).
 *
 * Two copies of one picture are proven the same by arithmetic, and then no
 * model is asked. That is only worth having if it is never wrong, so this
 * shows it the copies shops really make and the near misses that must be
 * refused, then runs whole scans with every outside service stubbed and
 * counts the model calls. No network, no cost.
 *
 *   node --experimental-strip-types --no-warnings scripts/check-same-photo.mjs
 *
 * On 943 listing pictures from the stored evaluation runs (26 Dec 2026): every
 * pair it called the same was the same photograph, 101 of 127 were also found
 * inside a phone screenshot, and all 39 it went on to accept by name were the
 * same product.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { loadEngine, localModule } from "./lib/engine.mjs";

let failures = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail !== "" ? `\n        ${typeof detail === "string" ? detail : JSON.stringify(detail)}` : ""}`);
  if (!ok) failures++;
};
const section = (t) => console.log(`\n── ${t} ──`);
console.error = () => {};
const photo = await import(localModule("same-photo"));
const { namesAgree } = await import(localModule("match-guards"));
const root = join(import.meta.dirname, "..");
const lamp = await sharp(readFileSync(join(root, "public/demo/star-projector.jpg"))).resize(800, 800).jpeg({ quality: 92 }).toBuffer();
const strips = await sharp(readFileSync(join(root, "public/demo/purple-whitening-strips.jpg"))).resize(800, 800, { fit: "cover" }).jpeg({ quality: 92 }).toBuffer();
const svg = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);

section("ONE PICTURE, AS SHOPS COPY IT");
const print = await photo.printOf(lamp);
const is = async (image) => photo.samePhoto(print, await photo.printOf(image));
check("a small thumbnail", await is(await sharp(lamp).resize(200).jpeg({ quality: 60 }).toBuffer()));
check("saved again at low quality", await is(await sharp(lamp).jpeg({ quality: 35 }).toBuffer()));
check("as a webp", await is(await sharp(lamp).resize(480).webp({ quality: 70 }).toBuffer()));
check("padded with white to another shape", await is(await sharp(lamp).extend({ left: 300, right: 300, top: 20, bottom: 20, background: "#fff" }).jpeg({ quality: 85 }).toBuffer()));
section("NOT THE SAME PICTURE");
check("another product", !(await is(strips)));
check("the same product in another colour", !(await is(await sharp(lamp).modulate({ hue: 120, saturation: 1.6 }).jpeg().toBuffer())));
check("mirrored", !(await is(await sharp(lamp).flop().jpeg().toBuffer())));
check("a sticker across one corner", !(await is(await sharp(lamp).composite([{ input: svg(260, 260, '<circle cx="130" cy="130" r="125" fill="#e11"/>'), left: 500, top: 40 }]).jpeg().toBuffer())));
check("a plain white square says nothing, even against itself", await (async () => {
  const p = await photo.printOf(await sharp({ create: { width: 300, height: 300, channels: 3, background: "#fff" } }).png().toBuffer());
  return !photo.samePhoto(p, p);
})());
check("a broken file is no print", (await photo.printOf(Buffer.from("not a picture"))) === null);

section("INSIDE A PHONE SCREENSHOT");
const shot = async (image, { width = 1000, left = 40, top = 230, dark = false } = {}) => sharp(svg(1080, 2340,
  `<rect width="1080" height="2340" fill="${dark ? "#111" : "#fff"}"/><rect x="40" y="110" width="1000" height="70" rx="35" fill="#888"/><rect x="50" y="1500" width="640" height="50" fill="#777"/><rect x="50" y="1600" width="260" height="80" fill="#c22"/><rect x="40" y="2100" width="1000" height="130" rx="20" fill="#222"/>`))
  .composite([{ input: await sharp(image).resize(width).toBuffer(), left, top }]).jpeg({ quality: 82 }).toBuffer();
const listing = await photo.printOf(await sharp(lamp).resize(240).jpeg({ quality: 70 }).toBuffer());
const shows = async (screenshot, p = listing) => photo.showsSamePhoto(await photo.scannedPhoto(screenshot), p);
check("found at full width", await shows(await shot(lamp)));
check("found small, on a dark page", await shows(await shot(lamp, { width: 640, left: 220, top: 560, dark: true })));
check("a different product's screenshot is not it", !(await shows(await shot(strips))));
check("the same product in another colour is not it", !(await shows(await shot(await sharp(lamp).modulate({ hue: 120, saturation: 1.6 }).toBuffer()))));

section("THE SECOND LOCK: WHAT THE NAMES SAY");
for (const [a, b] of [
  ["Astronaut Galaxy Star Projector | LED Light Nebula Lamp", "Astronaut Star Projector Galaxy Night Light with Remote"],
  ["RESTCLOUD Neck and Shoulder Relaxer, Cervical Traction Device", "Neck and Shoulder Relaxer Cervical Traction Pillow"],
  ["Apple AirPods Pro 3", "Apple, AirPods Pro 3, Active Noise Cancellation"],
  ["Electric Scalp Massager, 1 pc", "Rechargeable Electric Scalp Massager"],
]) check(`agree: "${a}" and "${b}"`, namesAgree(a, b) && namesAgree(b, a));
for (const [a, b, why] of [
  ["Upright GO S Posture Corrector", "Upright GO 2 Posture Corrector", "another model"],
  ["Apple AirPods Pro 2 Wireless Earbuds", "Apple AirPods Pro 3 Wireless Earbuds", "another generation"],
  ["Flowgun Air Massage Gun", "Flowgun Air Reuse Massage Gun", "a used one"],
  ["Stanley Quencher Tumbler 40 oz", "Stanley Quencher Tumbler 30 oz", "another size"],
  ["Silicone Pastry Brush", "Silicone Pastry Brush 5 pack", "a bigger pack"],
  ["Silicone Oil Brush for Cooking", "Non Stick 12 Cavity Appam Maker with Lid", "another thing sold with its photo"],
  ["Massage Gun Black", "Massage Gun Pink", "another colour"],
  ["Star Projector", "Star Projector Pro", "a better model"],
]) check(`refused, ${why}`, !namesAgree(a, b) && !namesAgree(b, a));

// ════════════════════════════════════════════════════════════════
Object.assign(process.env, {
  ANTHROPIC_API_KEY: "test", SERPAPI_KEY: "test", SERPER_API_KEY: "test", BLOB_READ_WRITE_TOKEN: "test",
  UPSTASH_REDIS_REST_URL: "https://redis.test", UPSTASH_REDIS_REST_TOKEN: "test",
});
const store = new Map();
const b64 = (v) => Buffer.from(v).toString("base64");
const json = (obj) => new Response(JSON.stringify(obj), { status: 200, headers: { "content-type": "application/json" } });
const page = (body, status = 200) => new Response(body, { status, headers: { "content-type": "text/html" } });
const reply = (text) => json({ stop_reason: "end_turn", content: [{ type: "text", text }] });
const redis = ([cmd, key, ...rest]) => {
  const c = String(cmd).toUpperCase();
  if (c === "GET") return store.has(key) ? b64(store.get(key)) : null;
  if (c === "MGET") return [key, ...rest].map((k) => (store.has(k) ? b64(store.get(k)) : null));
  if (c === "HSET") { const h = store.get(key) || {}; for (let i = 0; i < rest.length; i += 2) h[rest[i]] = String(rest[i + 1]); store.set(key, h); return 1; }
  if (c === "HGETALL") return Object.entries(store.get(key) || {}).flat().map(b64);
  if (c === "SET") { store.set(key, String(rest[0])); return "T0s="; }
  return c === "INCRBYFLOAT" ? "MA==" : 1;
};
const IMAGES = { lamp, thumb: await sharp(lamp).resize(240).jpeg({ quality: 70 }).toBuffer(), strips, other: await sharp(lamp).flop().jpeg().toBuffer() };
const NAME = "Astronaut Galaxy Star Projector Night Light";
const pageOf = ({ name = NAME, price = "59.99", image = "lamp", availability = "https://schema.org/InStock" }) =>
  `<html><head><script type="application/ld+json">${JSON.stringify({ "@type": "Product", name, image: `https://img.test/${image}`, offers: { "@type": "Offer", price, priceCurrency: "USD", availability } })}</script></head></html>`;
let scene, count;
globalThis.fetch = async (input, init = {}) => {
  const url = String(input?.url || input);
  if (url.startsWith("https://redis.test")) {
    const body = JSON.parse(init.body || "[]");
    return json(Array.isArray(body[0]) ? body.map((c) => ({ result: redis(c) })) : { result: redis(body) });
  }
  if (url.includes("currency-api")) return json({ date: "2026-10-01", usd: { usd: 1, eur: 0.9, gbp: 0.8 } });
  const image = /^https:\/\/img\.test\/(\w+)/.exec(url)?.[1];
  if (image) return new Response(IMAGES[image], { headers: { "content-type": "image/jpeg" } });
  const shop = /^https:\/\/([\w-]+)\.test\//.exec(url)?.[1];
  if (shop && scene.pages?.[shop]) return page(pageOf(scene.pages[shop]));
  if (shop && shop !== "blob") return page("gone", 404);
  if (url === "https://api.anthropic.com/v1/messages") {
    const { model, messages: [{ content }] } = JSON.parse(init.body);
    if (!JSON.stringify(content).includes("candidate product listing image")) { count.other++; return reply("{}"); }
    const n = content.filter((b) => b.type === "image").length - 1;
    count[model.includes("haiku") ? "screen" : "gate"]++;
    count.judged += model.includes("haiku") ? 0 : n;
    return reply(JSON.stringify(Array.from({ length: n }, (_, i) => ({ candidate: i + 1, match: scene.says || "similar", tie: scene.says ? "part" : "none", why: "judged" }))));
  }
  if (url === "https://google.serper.dev/lens") {
    count.lens++;
    return json({ credits: 3, organic: scene.lens.map((l) => ({ title: NAME, link: `https://${l.at}.test/products/p`, source: l.at, ...l, thumbnailUrl: `https://img.test/${l.image || "thumb"}` })) });
  }
  if (url.startsWith("https://google.serper.dev/")) { count.search++; return json({ organic: [], shopping: [], credits: 1 }); }
  if (url.startsWith("https://serpapi.com/account.json")) return json({ total_searches_left: 200 });
  if (url.startsWith("https://serpapi.com/search.json")) return json({ visual_matches: [], organic_results: [], shopping_results: [] });
  throw new Error(`unmocked fetch: ${url}`);
};
(await import(localModule("net-guard"))).setResolverForChecks(async () => [{ address: "93.184.216.34" }]);
const engine = await loadEngine();
const scan = async (from, next) => {
  scene = next;
  count = { gate: 0, screen: 0, judged: 0, other: 0, lens: 0, search: 0 };
  return engine.scanProductUrl(`https://${from}.test/products/p`, "us", "verdict");
};
const claude = () => count.gate + count.screen + count.other;
const asking = { dropshop: {} };
const cheap = { at: "honest", price: "$34.00" };

section("A WHOLE SCAN, WITHOUT A MODEL");
{
  const r = await scan("dropshop", { pages: { ...asking, honest: { price: "34.00" } }, lens: [{ at: "dropshop", price: "$59.99" }, cheap, { at: "third", price: "$45.00" }, { at: "blog", price: "$40.00", image: "other" }] });
  check("the verdict is made, on the cheapest shop with that photo", r.mode === "VERDICT" && r.sourceProduct.price === 34 && r.matchConfidence === "exact" && r.analysis.verdict === "HIGH_MARKUP", { mode: r.mode, price: r.sourceProduct.price });
  check("no model was asked anything", claude() === 0, count);
  check("the evidence names the other shops with the photo, cheapest first, without the seller", JSON.stringify(r.evidence.samePhoto) === JSON.stringify([{ site: "honest.test", price: 34 }, { site: "third.test", price: 45 }]), r.evidence.samePhoto);
  check("and says what ties them", r.evidence.tie === "Same product photo", r.evidence.tie);
}
section("THE NEXT SHOP WITH THAT PHOTO");
{
  const r = await scan("copycat", { pages: { copycat: { price: "79.95", name: "Galaxy Star Projector Astronaut Lamp" }, honest: { price: "34.00" } }, lens: [] });
  check("is known at sight: same source, its own asking price", r.mode === "VERDICT" && r.sourceProduct.price === 34 && r.analysis.retailEstimate === 79.95, { mode: r.mode, e: r.engineUsed, price: r.sourceProduct?.price });
  check("no search and no model", claude() === 0 && count.lens === 0 && count.search === 0, count);
  check("the shop the memory points to is not told it is its own source", !String((await scan("honest", { pages: { honest: { price: "34.00" } }, lens: [] })).engineUsed || "").includes("photo_memory"));
  const pro = await scan("proshop", { pages: { proshop: { name: "Astronaut Galaxy Star Projector Pro" }, honest: { price: "34.00" } }, lens: [] });
  check("another model with the same photo is not answered from memory", !String(pro.engineUsed || "").includes("photo_memory") && count.lens > 0);
  const recolour = await scan("mirror", { pages: { mirror: { image: "other" }, honest: { price: "34.00" } }, lens: [] });
  check("nor is another photo", !String(recolour.engineUsed || "").includes("photo_memory") && count.lens > 0);
}
{
  const real = Date.now;
  Date.now = () => real() + 48 * 3_600_000;
  const up = await scan("latecomer", { pages: { latecomer: { price: "70.00" }, honest: { price: "38.50" } }, lens: [] });
  check("two days later its price is read again", up.sourceProduct.price === 38.5 && count.lens === 0, { price: up.sourceProduct.price, count });
  Date.now = () => real() + 96 * 3_600_000;
  const gone = await scan("later", { pages: { later: { price: "70.00" }, honest: { price: "38.50", availability: "https://schema.org/OutOfStock" } }, lens: [] });
  check("and once it has sold out it is searched for again", !String(gone.engineUsed || "").includes("photo_memory") && count.lens > 0, gone.engineUsed);
  Date.now = real;
}
section("EVERY SCAN MAKES THE NEXT ONE KNOW MORE");
{
  store.clear();
  const honest = { honest: { price: "34.00" } };
  await scan("dropshop", { pages: { ...asking, ...honest }, lens: [cheap, { at: "third", price: "$45.00" }] });
  const second = await scan("copycat", { pages: { copycat: { price: "79.95" }, ...honest }, lens: [] });
  check("the second shop's result shows the first search's shops, and the first shop without its name", JSON.stringify(second.evidence.samePhoto) === JSON.stringify([{ site: "honest.test", price: 34 }, { site: "third.test", price: 45 }, { site: "", price: 59.99 }]), second.evidence.samePhoto);
  const third = await scan("bargain", { pages: { bargain: { price: "20.00" }, ...honest }, lens: [] });
  check("the third shows four", third.evidence.samePhoto?.length === 4, third.evidence.samePhoto);
  const fourth = await scan("late", { pages: { late: { price: "64.00" }, ...honest }, lens: [] });
  check("a scanned page cheaper than the found price is not held up as proof", !fourth.evidence.samePhoto.some((s) => s.price === 20), fourth.evidence.samePhoto);
  check("all of it without a model or a search", claude() === 0 && count.lens === 0);
}
section("AND A MISTAKE IS LEARNED FROM");
{
  const { doubtListing } = await import(localModule("identity-cache"));
  await doubtListing("https://honest.test/products/p?utm_source=x");
  const r = await scan("copycat", { says: "similar", pages: { copycat: { price: "79.95" }, honest: { price: "34.00" } }, lens: [cheap] });
  check("after a report, neither memory nor photo leads to that listing: it is judged afresh", count.lens === 1 && count.gate > 0 && !String(r.engineUsed).includes("photo_memory"), { count, e: r.engineUsed });
  check("and when the judge agrees with the report, it is no longer a verdict", r.mode !== "VERDICT", r.mode);
}
section("WHERE A MODEL STILL DECIDES");
{
  store.clear();
  await scan("dropshop", { says: "similar", pages: asking, lens: [{ ...cheap, title: `${NAME} Pro` }] });
  check("the same photo on another model", count.gate > 0, count);
  store.clear();
  await scan("dropshop", { says: "similar", pages: asking, lens: [{ at: "news", link: "https://news.test/story/lamp" }] });
  check("the same photo on a page that sells nothing", count.gate > 0, count);
  store.clear();
  const r = await scan("dropshop", { says: "exact", pages: { ...asking, honest: { price: "34.00" }, cheaper: { price: "21.00" } }, lens: [cheap, { at: "cheaper", price: "$21.00", image: "other" }, { at: "dearer", price: "$50.00", image: "other" }] });
  check("a lower price with another photo, and only that one", r.sourceProduct.price === 21 && count.judged === 1, { price: r.sourceProduct.price, count });
  store.clear();
  process.env.PHOTO_PROOF = "off";
  await scan("dropshop", { says: "exact", pages: { ...asking, honest: { price: "34.00" } }, lens: [cheap] });
  check("everything, with PHOTO_PROOF=off", count.gate > 0, count);
  delete process.env.PHOTO_PROOF;
}
console.log(failures ? `\n${failures} check(s) FAILED` : "\nAll checks passed.");
process.exit(failures ? 1 : 0);
