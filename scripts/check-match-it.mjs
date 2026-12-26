/**
 * MAKE THEM MATCH IT. The proof a shopper holds up to a seller, or sends
 * them, may only say what the scan proved: an exact match, at an ordinary
 * shop, in the seller's own money, with delivery stated or said to be extra.
 * This runs src/lib/match-request.ts. No network, no cost.
 *
 *   node --experimental-strip-types --no-warnings scripts/check-match-it.mjs
 */
import { localModule } from "./lib/engine.mjs";

const { counters, matchProof, matchRequest, warnComment, COMMENT_LIMIT } = await import(localModule("match-request"));
let failures = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok ? `\n        ${JSON.stringify(detail)}` : ""}`);
  if (!ok) failures++;
};
const scan = {
  mode: "VERDICT", verdict: "HIGH_MARKUP", matchConfidence: "exact", title: "Star Projector", platform: "Lamp Shop",
  link: "https://lamp.example/p/1", asking: 59.99, found: 34, at: Date.UTC(2026, 11, 26, 14, 19, 32),
};
const p = matchProof(scan);
check("an exact match at a shop is a proof", p?.asking === "$59.99" && p.found === "$34.00" && p.saved === "$25.99" && p.checked === "26 Dec 2026, 14:19 UTC", p);
for (const [why, change] of [
  ["a lookalike", { matchConfidence: "likely" }], ["a fair price", { verdict: "FAIR" }], ["a cheapest-link card", { mode: "FINDER" }],
  ["a wholesaler", { platform: "Alibaba.com" }], ["a dearer listing", { found: 70 }], ["a listing with no shop's name", { platform: "" }],
]) check(`${why} is never held up to a seller`, matchProof({ ...scan, ...change }) === null);
check("delivery that is not stated is said to be extra", p.delivery === "before delivery" && /before delivery/.test(matchRequest(p)));
check("a stated fee is already in the price", matchProof({ ...scan, deliveryFee: 5 }).delivery === "delivery included" && matchProof({ ...scan, deliveryFee: 0 }).delivery === "free delivery");
const eur = matchProof({ ...scan, asking: 60, found: 30, original: { amount: 54, currency: "EUR" } });
check("a seller who asks in euros is asked in euros", eur.asking === "\u20ac54.00" && eur.found === "\u20ac27.00", eur);
check("the message carries both prices, the shop and the link", ["$59.99", "$34.00", "Lamp Shop", scan.link].every((t) => matchRequest(p).includes(t)));
check("a link that is only a search is not sent as proof", !matchRequest(matchProof({ ...scan, linkIsDirect: false })).includes("http"));

// The comment a person can post where they saw it.
const all = (proof) => [0, 1, 2, 3, 4].map((n) => warnComment(proof, n));
const dear = matchProof({ ...scan, asking: 1299.99, found: 1034.5, original: { amount: 12999.9, currency: "MAD" } });
check("five different comments, each with the found price", new Set(all(p)).size === 5 && all(p).every((c) => c.includes("$34.00")), all(p));
check("each fits the shortest comment box, long prices included", [...all(p), ...all(dear)].every((c) => c.length <= COMMENT_LIMIT), [...all(p), ...all(dear)].map((c) => c.length));
check("each says whether shipping is in the price", all(p).every((c) => /before shipping/.test(c)) && all(matchProof({ ...scan, deliveryFee: 0 })).every((c) => /free shipping/.test(c)));
check("none names a shop, links anywhere or accuses anyone", all(p).every((c) => !/Lamp Shop|http|www|\.com|scam|fraud|rip|fake|steal/i.test(c)));
check("each carries our name, so a reader can look it up", all(p).every((c) => /BustedLab/.test(c)));

// If they argue: an answer to each thing a seller says, and none this scan cannot back.
const days = (min, max) => ({ min, max });
const twins = [{ site: "lamp.shop", price: 34 }, { site: "other.shop", price: 41 }];
const you = (list, they) => list.find((c) => c.they.startsWith(they))?.you;
const bare = counters(p, {});
check("with nothing measured, nothing is claimed about photos, speed or returns", !bare.some((c) => /photo|sooner|return|fake|quality/i.test(c.they + c.you)), bare);
check("and there is still something to say, ending on a question they answer with a number", bare.length >= 3 && bare.at(-1).you === "How close can you get?", bare);
check("the same photo is claimed only when it was measured", /same photo/.test(you(counters(p, { samePhoto: twins }), "Ours is better")) && !/same photo/.test(you(counters(p, { tie: "Same product photo" }), "Ours is better")));
check("other shops are counted as they are", /^2 other shops/.test(you(counters(p, { samePhoto: twins }), "Theirs is a fake")) && !you(counters(p, { samePhoto: twins.slice(1) }), "Theirs is a fake"));
check("where they really are faster it says so, and asks what that is worth", /^It does\. 2 to 4 days, not 9 to 12 days\./.test(you(counters(p, { offers: { asking: { deliveryDays: days(2, 4) }, found: { deliveryDays: days(9, 12) } } }), "Ours arrives")));
check("delivery left out of the price is admitted", /^True\./.test(you(bare, "That is without")) && !/True/.test(you(counters(matchProof({ ...scan, deliveryFee: 0 }), {}), "That is without")));
check("it accuses nobody and names no shop", !counters(p, { samePhoto: twins, tie: "Same logo", offers: { found: { returnDays: 30 } } }).some((c) => /Lamp Shop|lamp\.shop|scam|fraud|liar|steal/i.test(c.you)));

console.log(`\n${failures === 0 ? "All match-it checks passed." : `${failures} FAILED`}`);
process.exit(failures === 0 ? 0 : 1);
