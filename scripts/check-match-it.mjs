/**
 * MAKE THEM MATCH IT. The proof a shopper holds up to a seller, or sends
 * them, may only say what the scan proved: an exact match, at an ordinary
 * shop, in the seller's own money, with delivery stated or said to be extra.
 * This runs src/lib/match-request.ts. No network, no cost.
 *
 *   node --experimental-strip-types --no-warnings scripts/check-match-it.mjs
 */
import { localModule } from "./lib/engine.mjs";

const { matchProof, matchRequest } = await import(localModule("match-request"));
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

console.log(`\n${failures === 0 ? "All match-it checks passed." : `${failures} FAILED`}`);
process.exit(failures === 0 ? 0 : 1);
