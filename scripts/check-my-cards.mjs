/**
 * YOUR CARDS: the shelf on the front page. It lives in the person's own
 * browser, so what is checked is that nothing leaves it, that a damaged or
 * planted list is ignored, and that the total is money no fair price or
 * unconfirmed match is counted in.
 *
 *   node --experimental-strip-types --no-warnings scripts/check-my-cards.mjs
 */
import { readFileSync } from "node:fs";
import { importSrc, check, section, finish } from "./lib/harness.mjs";

const m = await importSrc("lib/my-cards.ts");
const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
let clock = 1e12;
const card = (over = {}) => ({ verdict: "HIGH_MARKUP", mode: "VERDICT", matchConfidence: "exact", retailPrice: 59.99, wholesalePrice: 34, markup: 76, savings: 25.99, productTitle: "Lamp", recordedAt: ++clock, scanId: `s${clock}`, ...over });

section("WHAT IS KEPT");
const one = m.addCard([], card(), "color");
check("a verdict joins the shelf", one.length === 1);
check("the newest stands first", m.addCard(one, card({ productTitle: "Mug", retailPrice: 20 }), "black")[0].data.productTitle === "Mug");
check("picking the other finish changes the card and adds none", (() => { const l = m.addCard(one, one[0].data, "black"); return l.length === 1 && l[0].finish === "black"; })());
check("the same product at the same prices is one card", m.addCard(one, card(), "color").length === 1);
check("a scan that proved nothing is not kept", m.addCard([], card({ mode: "UNRESOLVED" }), "color").length === 0);
check("an example is not kept", m.addCard([], card({ isDemo: true }), "color").length === 0);
let many = []; for (let i = 0; i < 40; i++) many = m.addCard(many, card({ productTitle: `P${i}` }), "color");
check("it stops at 24", many.length === 24 && many[0].data.productTitle === "P39");

section("THE TOTAL");
check("adds what was asked above the going price", m.keptTotal([...one, { data: card({ savings: 10 }), finish: "color" }]) === 35.99);
check("a fair price adds nothing", m.keptTotal([{ data: card({ verdict: "FAIR", savings: 4 }), finish: "color" }]) === 0);
check("neither does a closest match", m.keptTotal([{ data: card({ mode: "FINDER", savings: 99 }), finish: "color" }]) === 0);

section("WHAT IS FOUND IN STORAGE");
check("what was stored comes back", m.readCards(JSON.stringify(one)).length === 1);
for (const [name, raw] of [["nothing", null], ["broken text", "[{"], ["something else", '{"a":1}'], ["a card with no price", JSON.stringify([{ finish: "color", data: { ...card(), savings: "9" } }])], ["an unknown finish", JSON.stringify([{ finish: "gold", data: card() }])]])
  check(`${name} is an empty shelf`, m.readCards(raw).length === 0);

section("IT STAYS ON THE DEVICE");
for (const f of ["lib/my-cards.ts", "components/MyCards.tsx"]) check(`${f} sends nothing`, !/fetch\(|sendBeacon|track\(/.test(read(f)));
check("the privacy page says so", read("app/privacy/page.tsx").includes("Forget them"));
finish();
