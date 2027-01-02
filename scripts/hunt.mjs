/**
 * Sends the machine hunting (src/lib/hunt.ts), one product at a time, until
 * the day's number is used. Run once a day by .github/workflows/hunt.yml. It
 * decides nothing and spends nothing by itself: the site does the hunting,
 * and answers "off" until HUNTS_PER_DAY is set in Vercel.
 */
const BASE = (process.env.BASE_URL || "https://www.bustedlab.com").replace(/\/$/, "");
const TOKEN = process.env.ANALYTICS_TOKEN || "";
if (!TOKEN) { console.error("ANALYTICS_TOKEN is not set."); process.exit(1); }

const ends = {};
let failures = 0, spent = 0;
for (let i = 0; i < 60; i++) {
  let report = null;
  try {
    const res = await fetch(`${BASE}/api/studio`, {
      method: "POST", body: JSON.stringify({ op: "hunt" }), signal: AbortSignal.timeout(200_000),
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json", "User-Agent": "BustedLabHunt/1.0" },
    });
    if (res.status === 404) { console.log("This version of the site has no Studio yet."); break; }
    if (!res.ok) throw new Error(`answered ${res.status}`);
    report = await res.json();
  } catch (err) {
    console.error(`hunt ${i + 1}: ${err.message}`);
    // Two in a row is an outage, not bad luck.
    if (++failures >= 2) process.exit(1);
    continue;
  }
  failures = 0;
  spent += report.claudeUsd || 0;
  ends[report.end] = (ends[report.end] || 0) + 1;
  console.log(`hunt ${i + 1}: ${report.end}${report.kind ? ` (${report.kind})` : ""}`);
  if (["off", "day_done", "waiting"].includes(report.end)) break;
}
console.log(`\n${ends.caught || 0} caught. Claude: $${spent.toFixed(3)}. ${JSON.stringify(ends)}`);
