import { compareOffers, type OfferFacts, type OfferRow } from "@/lib/offer-facts";

/**
 * What the difference in price buys.
 *
 * A lower price is only a better deal if the rest of the offer holds up. So
 * the two shops are put side by side on what each one states about delivery,
 * returns and reviews. What a shop does not state is shown as not stated,
 * never filled in, and when neither says anything the page says that too.
 */
interface Props {
  offers?: { asking?: OfferFacts; found?: OfferFacts };
  /** The two prices in dollars, when there is a verdict. */
  prices?: { asking: number; found: number };
}

const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const GAIN: Record<OfferRow["what"], string> = { Delivery: "better delivery", Returns: "longer returns", Reviews: "better reviews" };
const join = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`);
const unknown = (text: string) => text === "Not stated" || undefined;

function answer(rows: OfferRow[]): string {
  const dearer = rows.filter((r) => r.better === "asking").map((r) => GAIN[r.what]);
  const cheaper = rows.filter((r) => r.better === "found").map((r) => GAIN[r.what]);
  if (dearer.length && cheaper.length) return `It buys ${join(dearer)}. The cheaper shop has ${join(cheaper)}.`;
  if (dearer.length) return `It buys ${join(dearer)}. You decide if that is worth it.`;
  if (cheaper.length) return `Nothing they state. The cheaper shop also has ${join(cheaper)}.`;
  if (rows.some((r) => r.better === "same")) return "Nothing we can see. Both shops promise the same.";
  return rows.length ? "Only one of them says. Ask the other before you pay." : "Neither shop says. Check delivery and returns before you pay.";
}

export default function OfferCompare({ offers, prices }: Props) {
  if (!prices) {
    const rows = compareOffers(undefined, offers?.found);
    if (!rows.length) return null;
    return (
      <section className="offers">
        <h2 className="offers-title">What this shop promises</h2>
        <dl className="offers-terms">{rows.map((r) => <div key={r.what}><dt>{r.what}</dt><dd>{r.found}</dd></div>)}</dl>
      </section>
    );
  }
  const gap = prices.asking - prices.found;
  if (!(gap > 0)) return null;
  const rows = compareOffers(offers?.asking, offers?.found);
  return (
    <section className="offers">
      <h2 className="offers-title">What does the extra {usd(gap)} buy?</h2>
      <p className="offers-answer">{answer(rows)}</p>
      {rows.length > 0 && (
        <>
          <table>
            <thead>
              <tr><td /><th scope="col">{usd(prices.asking)}</th><th scope="col">{usd(prices.found)}</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.what}>
                  <th scope="row">{r.what}</th>
                  <td data-better={r.better === "asking" || undefined} data-unknown={unknown(r.asking)}>{r.asking}</td>
                  <td data-better={r.better === "found" || undefined} data-unknown={unknown(r.found)}>{r.found}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="offers-note">As each shop states it.</p>
        </>
      )}
    </section>
  );
}
