/**
 * THE CAMERA'S MONEY. A price typed in dirhams must never travel as dollars:
 * the engine compares like with like, and "$299" for 299 dirhams is a false
 * accusation. This runs src/lib/viewfinder.ts, which decides the money a
 * phone starts with and the ones it can switch to. No network, no cost.
 *
 *   node --experimental-strip-types --no-warnings scripts/check-camera.mjs
 */
import { localModule } from "./lib/engine.mjs";

const { currencyFor, nextCurrency, symbolOf, typedPrice } = await import(localModule("viewfinder"));
const { normalizeCurrency } = await import(localModule("fx"));
let failures = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok ? `\n        ${detail}` : ""}`);
  if (!ok) failures++;
};

for (const [zone, language, want] of [
  ["Africa/Casablanca", "ar-MA", "MAD"], ["Africa/Casablanca", "en-US", "MAD"], ["Europe/Paris", "en-US", "EUR"], ["Europe/London", "en-GB", "GBP"],
  ["America/New_York", "en-US", "USD"], ["America/Toronto", "en-US", "CAD"], ["Australia/Perth", "en-US", "AUD"], ["Asia/Kolkata", "en-IN", "INR"],
  ["", "de-CH", "CHF"], ["", "sv-SE", "SEK"], ["Etc/UTC", "en-US@posix", "USD"], ["Etc/UTC", "", "USD"], ["America/New_York", "es", "USD"],
]) check(`a phone in "${zone}" set to "${language}" starts in ${want}`, currencyFor(zone, language) === want, currencyFor(zone, language));

const round = (here) => { const seen = [here]; for (let c = nextCurrency(here, here); c !== here && seen.length < 12; c = nextCurrency(c, here)) seen.push(c); return seen; };
check("dirhams, then the big five, then dirhams again", round("MAD").join() === "MAD,USD,EUR,GBP,CAD,AUD", round("MAD").join());
check("no money is offered twice", round("EUR").join() === "EUR,USD,GBP,CAD,AUD", round("EUR").join());
check("a money with no sign of its own is written with its code", symbolOf("MAD") === "MAD " && symbolOf("USD") === "$");
for (const code of ["MAD", "CHF", "SEK", "INR", "IDR", "AED", "KRW", "NZD", "VND"]) check(`the engine knows ${code}`, normalizeCurrency(code) === code, normalizeCurrency(code));
check("299,000 rupiah can be typed, words cannot", typedPrice("299000") && typedPrice("12.50") && !typedPrice("12.505") && !typedPrice("abc"));

console.log(`\n${failures === 0 ? "All camera checks passed." : `${failures} FAILED`}`);
process.exit(failures === 0 ? 0 : 1);
