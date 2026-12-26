/**
 * CONTENT CHECK. Words the product cannot back must not reach a card, a
 * caption or a toast, and a name from the illustrative quotes must never turn
 * up as "live" activity. These are combined at random per scan or per toast,
 * so one bad line in a pool is eventually printed on somebody's card.
 *
 *   node --experimental-strip-types --no-warnings scripts/check-content.mjs
 */
import { importSrc, check, section, finish } from "./lib/harness.mjs";

const { TOAST_FIRST_NAMES } = await importSrc("content/toast-names.ts");
const { REACTIONS } = await importSrc("content/reactions.ts");
const copy = await importSrc("lib/verdict-copy.ts");

// ════════════════════════════════════════════════════════════════
section("TOAST NAMES ARE NOT THE QUOTE NAMES");

const quoteNames = REACTIONS.quotes.map(q => q.name.split(" ")[0].toLowerCase());
const clash = TOAST_FIRST_NAMES.filter(n => quoteNames.includes(n.toLowerCase()));
check("no toast first name is a first name from the reactions", clash.length === 0, clash.join(", "));
check("the pool is still large enough to feel random", TOAST_FIRST_NAMES.length >= 35, String(TOAST_FIRST_NAMES.length));

// ════════════════════════════════════════════════════════════════
section("EVERY LINE THE CARD CAN SAY, IN EVERY SITUATION");

const voice = await importSrc("lib/verdict-voice.ts");
const { calculateVerdict } = await importSrc("lib/verdict.ts");
const TITLES = ["Humidifier", "Dog leash", "Vitamin C Serum", "Yoga Mat", "Linen Shirt", "Running Shoes", "Wireless Earbuds", "Star Projector", "Portable Blender", "Tote Bag", "Cooling Pillow", "Posture Corrector"];
const PAIRS = [[149.95, 48.88], [59.99, 34], [89, 14.5], [310, 29], [18.5, 4], [1299, 620], [40, 11], [22, 17], [31.99, 24], [120, 98], [75, 60], [12, 11.5], [30, 30.4], [20, 24]];
const said = [];
for (const title of TITLES) for (const [ask, found] of PAIRS) for (const priceTyped of [false, true]) for (const twins of [0, 1, 3]) for (const platform of ["eBay", "AliExpress"]) {
  const facts = { ...calculateVerdict(ask, found), retailPrice: ask, wholesalePrice: found, productTitle: title, platform, priceTyped, samePhoto: Array.from({ length: twins }, (_, i) => ({ site: `s${i}.com`, price: found + i })) };
  for (const r of voice.remarksFor(facts)) said.push({ ...r, facts });
  for (const matchConfidence of ["exact", "likely", "unverified"]) for (const r of voice.remarksFor({ ...facts, verdict: "UNVERIFIED", matchConfidence })) said.push({ ...r, facts: { ...facts, verdict: "UNVERIFIED", matchConfidence } });
}
const show = (list) => [...new Set(list.map(r => r.say))].slice(0, 6).join(" | ");
const none = (name, re, list = said) => { const hit = list.filter(r => re.test(r.say)); check(name, hit.length === 0, show(hit)); };
const distinct = (verdict) => new Set(said.filter(r => r.facts.verdict === verdict).map(r => r.id)).size;
check("enough lines that a feed of cards does not repeat itself", distinct("HIGH_MARKUP") >= 55 && distinct("OVERPRICED") >= 35 && distinct("FAIR") >= 28 && distinct("UNVERIFIED") >= 20,
  ["HIGH_MARKUP", "OVERPRICED", "FAIR", "UNVERIFIED"].map(distinct).join(" / "));
none("no dash, no empty number, nothing unfinished", /[\u2013\u2014]|undefined|NaN|\$-|\s\s|^$/);
const long = said.filter(r => r.say.length > 105);
check("every line is short enough to be read in one look", long.length === 0, show(long));
none("nobody is accused of a crime", /scam|fraud|robb(ed|ing)|liar|lied|thief|theft|criminal|illegal|counterfeit/i);
none("nothing is claimed about what the seller paid, or where it ships from", /cost(s)? them|they paid|actually costs|ships from|warehouse|factory|china/i);
none("no shop is named on a verdict", /ebay|aliexpress|s\d\.com/i, said.filter(r => r.facts.verdict !== "UNVERIFIED"));
none("no line leans on the worn patterns of machine writing", /isn't just|not just|game.?changer|unlock|elevate|seamless|let that sink in|in a world|here's the thing/i);
none("a match that is not confirmed is never called the same, verified, the lowest or in stock", /\bsame (product|thing|one)\b|verif|confirm|lowest|cheapest|in stock|identical/i, said.filter(r => r.facts.verdict === "UNVERIFIED" && r.facts.matchConfidence !== "exact"));
const when = (id, ok) => { const hit = said.filter(r => r.id === id); check(`"${hit[0]?.say.slice(0, 46)}" only when it is true`, hit.length > 0 && hit.every(r => ok(r.facts, r.say)), hit.find(r => !ok(r.facts, r.say))?.say); };
when("b-units", (f, say) => say.includes(` ${["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][Math.floor(f.retailPrice / f.wholesalePrice + 1e-9)]}.`));
when("b-dollar", (f, say) => say.includes(`${Math.round((1 - f.wholesalePrice / f.retailPrice) * 100)} cents`));
when("b-double", f => f.retailPrice > 2 * f.wholesalePrice && f.retailPrice < 3 * f.wholesalePrice);
when("b-zero", f => f.retailPrice >= 10 * f.wholesalePrice);
when("b-photos", f => f.samePhoto.length >= 2 && f.samePhoto.every(s => s.price < f.retailPrice));
when("b-photo", f => f.samePhoto.length >= 1);
when("b-cent", f => !f.priceTyped && Math.round(f.retailPrice * 100) % 100 >= 95);
when("b-source", f => f.platform === "AliExpress");
when("b-shelf", f => f.priceTyped);
when("f-cheaper", f => f.retailPrice < f.wholesalePrice);

none("a visual match is never called the same product", /\bsame (thing|product)\b|\btwin\b/i, TITLES.flatMap(productTitle => PAIRS.flatMap(([ask, found]) => voice.remarksFor({ ...calculateVerdict(ask, found), retailPrice: ask, wholesalePrice: found, productTitle, matchConfidence: "likely" }))));

// A feed: four hundred scans of thirty products, each knowing what the last cards said.
const feed = [];
for (let i = 0; i < 400; i++) {
  const ask = 60 + (i % 30) * 3.17, facts = { ...calculateVerdict(ask, 20), retailPrice: ask, wholesalePrice: 20, productTitle: `Product ${i % 30}` };
  feed.unshift(voice.pickRemark(facts, feed.slice(0, 26), String(i)).id);
}
const nearest = Math.min(...feed.map((id, i) => { const j = feed.indexOf(id, i + 1); return j < 0 ? 400 : j - i; }));
check("the same line never comes back within 26 cards", nearest > 26, String(nearest));
const top = Math.max(...Object.values(feed.reduce((n, id) => ({ ...n, [id]: (n[id] || 0) + 1 }), {})));
check("no line is a favourite", top <= 400 / 26 + 1, String(top));

// ════════════════════════════════════════════════════════════════
section("THE EVIDENCE STRIP AGREES WITH THE LINE UNDER IT");

for (const confidence of ["likely", "unverified"]) {
  const plate = copy.plateLabel("FINDER", confidence);
  const note = copy.evidenceNote("FINDER", confidence);
  check(`closest match (${confidence}): the label says neither confirmed nor verified`, !/confirm|verif/i.test(plate), plate);
  check(`closest match (${confidence}): the line under it still says the item is not confirmed`, /Exact item not confirmed/.test(note), note);
}
check("closest match that is an exact match says so on both lines",
      copy.plateLabel("FINDER", "exact") === "EXACT MATCH" && !/not confirmed/.test(copy.evidenceNote("FINDER", "exact")),
      copy.evidenceNote("FINDER", "exact"));
check("verdict card, exact match: EXACT MATCH", copy.plateLabel("VERDICT", "exact") === "EXACT MATCH");
check("verdict card, likely match: VISUAL MATCH", copy.plateLabel("VERDICT", "likely") === "VISUAL MATCH", copy.plateLabel("VERDICT", "likely"));
const allLabels = ["VERDICT", "FINDER"].flatMap(m => ["exact", "likely", "unverified"].map(c => copy.plateLabel(m, c)));
check("no label on any card says confirmed or verified", allLabels.every(l => !/confirm|verif/i.test(l)), allLabels.join(", "));

// ════════════════════════════════════════════════════════════════
section("THE LABEL OVER THE LOWER PRICE");

check("only a wholesaler's price is called wholesale", copy.sourceLabel("Alibaba.com") === "Wholesale from" && copy.sourceLabel("AliExpress") === "Wholesale from"
  && ["eBay", "Walmart", "Purely Relaxation", "", undefined].every(p => copy.sourceLabel(p) === "Sells for"));

// ════════════════════════════════════════════════════════════════
section("THE SHARE CAPTION");

const captions = [...Array(60)].map((_, i) => copy.shareCaption({ mode: "VERDICT", savings: 64.88 + i / 100, markup: 207, wholesalePrice: 3.12, hasPermalink: true }));
const kinds = new Set(captions.map(c => c.replace(/\$[\d.]+/, "$")));
check("ten friends sharing do not post one sentence", kinds.size >= 6, String(kinds.size));
check("each asks something, and brings the vote with the link", captions.every(c => /\? Vote here:$/.test(c)), captions[0]);
check("none calls the result verified, or accuses anyone", captions.every(c => !/verif|scam|fraud|steal|[\u2013\u2014]/i.test(c)));
check("and none promises a vote when there is no page to vote on", !/Vote/.test(copy.shareCaption({ mode: "VERDICT", savings: 64.88, markup: 207, wholesalePrice: 3.12, hasPermalink: false })));
check("a fair price is shared as good news", [0, 1, 2].every(m => /fair|honest/i.test(copy.shareCaption({ mode: "VERDICT", verdict: "FAIR", savings: 1, markup: m, wholesalePrice: 3.12, hasPermalink: true }))));
const finder = copy.shareCaption({ mode: "FINDER", savings: 0, markup: 0, wholesalePrice: 11.49, hasPermalink: true });
check("a closest match is captioned as the closest listing", finder.includes("Closest listing found: $11.49"), finder);

// ════════════════════════════════════════════════════════════════
section("CURRENCY AND FAILURE LINES");

const mad = copy.conversionNote({ amount: 299, currency: "MAD", asOf: "2026-10-01" });
check("a converted asking price names its currency and the rate date", mad.includes("MAD") && mad.includes("299") && mad.includes("Oct 1, 2026") && mad.includes("USD"), mad);
check("the original is printed in its own currency", copy.formatOriginalPrice({ amount: 49.99, currency: "EUR" }) === "€49.99");
const { readFileSync } = await import("node:fs");
const routeSource = readFileSync(new URL("../src/app/api/scan/route.ts", import.meta.url), "utf8");
const incomplete = routeSource.match(/const INCOMPLETE_MESSAGE = "([^"]+)"/)?.[1] || "";
check("the could-not-complete message says try again and that no scan was used",
  /could not be completed/.test(incomplete) && /did not use a free scan/.test(incomplete) && /Try again/.test(incomplete), incomplete);
for (const [label, line] of [["conversion note", mad], ["could-not-complete message", incomplete]]) {
  check(`no em dash in the ${label}`, !/\u2014/.test(line), line);
}

{
  // A pop-up that says "our test scan" has to be one: the numbers are the
  // ones the engine returned in the run it names.
  const { REAL_FINDS } = await importSrc("content/real-finds.ts");
  const { readFileSync } = await import("node:fs");
  const invented = REAL_FINDS.filter(f => {
    const run = JSON.parse(readFileSync(new URL(`../evals/results/run-${f.run}.json`, import.meta.url), "utf8"));
    return !run.scans.some(s => s.json?.mode === "VERDICT" && s.json.matchConfidence === "exact" &&
      s.json.analysis.retailEstimate === f.asked && s.json.sourceProduct.price === f.found);
  });
  check("every real find is a verdict in the run it names", REAL_FINDS.length > 0 && invented.length === 0, invented.map(f => f.name).join(", "));
}

finish("content");
