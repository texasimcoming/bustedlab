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

section("THE PIECES");
const a = f.shatter(cut);
const b = f.shatter(cut);
check("the same cut always breaks the same way", a.data.length === b.data.length && a.data.every((x, i) => x === b.data[i]));
check("no broken numbers in them", a.data.every(Number.isFinite), `${a.pieces} pieces`);
let area = 0;
for (let i = 0; i < a.data.length; i += a.stride * 3) {
  const v = [0, 1, 2].map((k) => a.data.subarray(i + k * a.stride, i + (k + 1) * a.stride));
  if (v[0][7] !== -1 || v[0][19] !== 0) continue;
  const [p, q, r] = v.map((x) => [x[0] + x[3], x[2] + x[5]]);
  area += Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) / 2;
}
const off = 6.4 * (whole - cut);
check("together they are exactly the part that came off", Math.abs(area - off) < 0.05, `${area.toFixed(2)} of ${off.toFixed(2)}`);

section("WHAT IT MAY SAY");
const facts = src.slice(src.indexOf("export interface FilmFacts"), src.indexOf("export const FILM_SECONDS"));
check("it is never given a shop, a link or a title", !/platform|shop\??:|seller|url\??:|title\??:/i.test(facts));
check("\"same product\" only for an exact match", src.includes('f.exact ? "Same product, another shop" : "Found at another shop"') && page.includes('exact: matchConfidence === "exact"'));
check("a typed price says so in the picture", src.includes('if (f.typed) write("Asking price typed in'));
check("nothing in it calls the lower price wholesale", !/wholesale/i.test(src));
check("nothing leaves the device", !/fetch\(|sendBeacon|XMLHttpRequest/.test(src));

section("WHAT IT COSTS A PHONE");
const kb = ["yours-room.webp", "yours-bands.webp", "yours-laser.webp", "yours.mp3"]
  .map((n) => statSync(new URL(`../public/film/${n}`, import.meta.url)).size / 1024)
  .reduce((s, x) => s + x);
check("the hall, its light and the sound are under half a megabyte", kb < 512, `${Math.round(kb)} KB`);
finish("your film");
