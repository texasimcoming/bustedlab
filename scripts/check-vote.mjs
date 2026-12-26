/**
 * "WOULD YOU PAY IT?", the vote on a shared scan. Every number it shows is a
 * vote somebody cast: one per visitor and scan, for a scan that exists, and
 * nothing readable about who cast it.
 *
 *   node --experimental-strip-types --no-warnings scripts/check-vote.mjs
 */
import { importSrc, env, reset, call, redis, check, section, finish } from "./lib/harness.mjs";

const route = await importSrc("app/api/vote/route.ts");
const lib = await importSrc("lib/redis.ts");
const vote = (body, { ip = "203.0.113.7", agent = "Phone" } = {}) => call(route.POST, "/api/vote", {
  method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json", "x-forwarded-for": ip, "user-agent": agent },
});
const scan = () => {
  const id = lib.newScanId();
  return lib.recordScan({ id, ts: Date.now(), title: "Lamp", category: "home", retailPrice: 60, wholesalePrice: 12, markup: 400, savings: 48, verdict: "HIGH_MARKUP", confidence: "high", matchConfidence: "exact", platform: "eBay", sourceUrl: "", imageUrl: "", productKey: "", cached: false }).then(() => id);
};

section("A VOTE");
env(); reset();
const id = await scan();
const first = await vote({ id, side: "ripoff" });
check("counts, and brings the count back", first.status === 200 && first.json.ripoff === 1 && first.json.worth === 0, JSON.stringify(first.json));
const again = await vote({ id, side: "worth" });
check("the same visitor again changes nothing", again.json.ripoff === 1 && again.json.worth === 0, JSON.stringify(again.json));
const other = await vote({ id, side: "worth" }, { ip: "203.0.113.8" });
check("someone else is counted", other.json.ripoff === 1 && other.json.worth === 1, JSON.stringify(other.json));
check("two votes cast, two in the funnel", Number(redis.peek("stat:vote_cast:total")) === 2);
check("no address is readable in storage", !redis.keys().some(k => k.includes("203.0.113")), redis.keys().join(" "));

section("WHAT IS REFUSED");
for (const [label, body, status] of [
  ["a side that is not one", { id, side: "maybe" }, 400],
  ["an id that is not one", { id: "../../etc", side: "worth" }, 400],
  ["a scan that does not exist", { id: "abcdefgh12345678", side: "worth" }, 404],
  ["no body", null, 503],
]) {
  const res = await vote(body, { ip: "198.51.100.1" });
  check(`${label}: ${status}, no count shown`, res.status === status && res.json.worth === undefined, `${res.status} ${JSON.stringify(res.json)}`);
}
let last;
for (let i = 0; i < 65; i++) last = await vote({ id, side: "ripoff" }, { ip: "192.0.2.5", agent: `Phone ${i}` });
check("one address cannot flood it", last.status === 429);

finish("vote");
