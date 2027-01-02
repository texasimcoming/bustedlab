/**
 * "YOUR FILM", the ten second clip a verdict can be turned into. It is posted
 * where nobody can ask it a question, so what it may say is checked here: only
 * a verdict against the price gets one, the cut is to scale, the price beside
 * the laser starts and stops at the two real ones, and no shop is in it.
 *
 *   node --experimental-strip-types --no-warnings scripts/check-your-film.mjs
 */
import { readFileSync, statSync } from "node:fs";
import { importSrc, check, section, finish } from "./lib/harness.mjs";

const f = await importSrc("lib/your-film.ts");
const src = readFileSync(new URL("../src/lib/your-film.ts", import.meta.url), "utf8");
const page = readFileSync(new URL("../src/components/ResultsPage.tsx", import.meta.url), "utf8");

section("WHO GETS ONE");
const real = { verdict: "HIGH_MARKUP", asking: 59.99, found: 34, image: "/x.webp" };
check("a busted price does", f.canFilm(real));
check("an overpriced one does", f.canFilm({ ...real, verdict: "OVERPRICED" }));
check("a fair price does not", !f.canFilm({ ...real, verdict: "FAIR" }));
check("an unverified one does not", !f.canFilm({ ...real, verdict: "UNVERIFIED" }));
check("nor one with no picture, no price, or nothing to cut",
  !f.canFilm({ ...real, image: "" }) && !f.canFilm({ ...real, found: 0 }) && !f.canFilm({ ...real, found: 59.99 }) && !f.canFilm({ ...real, asking: 20 }));
check("the page only offers it on a verdict, never on a closest match", page.includes('filmed = mode === "VERDICT" && canFilm('));

section("THE CUT IS TO SCALE");
const whole = f.laserAt(0, 0);
for (const [asking, found] of [[59.99, 34], [100, 50], [24.99, 14.5], [1200, 300]]) {
  const z = f.cutHeight(asking, found);
  check(`${asking} against ${found}: ${Math.round((100 * z) / whole)}% stays`, Math.abs(z / whole - found / asking) < 1e-9);
}
const cut = f.cutHeight(59.99, 34);
check("the laser starts at the asking price", f.laserAt(0.5, cut) === whole);
check("and stops at the found one before the cut", Math.abs(f.laserAt(3, cut) - cut) < 1e-9);
let last = Infinity;
let down = true;
for (let t = 0; t <= 3.2; t += 0.02) {
  const z = f.laserAt(t, cut);
  if (z > last + 1e-9) down = false;
  last = z;
}
check("and only ever moves down", down);

section("THE PART THAT COMES OFF");
check("what stays and what falls meet exactly at the honest price", src.includes("part: [-99, cut - mid]") && src.includes("part: [cut - mid, 99]"));
check("it has not moved before the cut", JSON.stringify(f.fallAt(0)) === JSON.stringify({ roll: 0, x: 0, y: 0 }));
let falls = true;
let before = f.fallAt(0);
for (let t = 0.02; t <= 4; t += 0.02) {
  const at = f.fallAt(t);
  if (![at.roll, at.x, at.y].every(Number.isFinite) || at.y > before.y + 1e-9 || at.roll > before.roll + 1e-9) falls = false;
  before = at;
}
check("it only ever falls, and never comes back", falls);
check("it is under the water before the honest price is read out", f.fallAt(2).y < -whole, `${f.fallAt(2).y.toFixed(1)} m`);

section("WHAT IT MAY SAY");
const facts = src.slice(src.indexOf("export interface FilmFacts"), src.indexOf("export const FILM_SECONDS"));
check("it is never given a shop, a link or a title", !/platform|shop\??:|seller|url\??:|title\??:/i.test(facts));
check("\"same product\" only for an exact match", src.includes('f.exact ? "Same product, another shop" : "Found at another shop"') && page.includes('exact: matchConfidence === "exact"'));
check("a typed price says so in the picture", src.includes('if (f.typed) write("Asking price typed in'));
check("nothing in it calls the lower price wholesale", !/wholesale/i.test(src));
check("nothing leaves the device", !/fetch\(|sendBeacon|XMLHttpRequest/.test(src));

section("WHAT IT COSTS A PHONE");
const kb = ["market.webp", "yours.mp3"]
  .map((n) => statSync(new URL(`../public/film/${n}`, import.meta.url)).size / 1024)
  .reduce((s, x) => s + x);
check("the market and the sound are under 300 KB", kb < 300, `${Math.round(kb)} KB`);
finish("your film");
