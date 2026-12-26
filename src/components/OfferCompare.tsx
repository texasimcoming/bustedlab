import { compareOffers, UNSTATED, whatItBuys, type OfferFacts } from "@/lib/offer-facts";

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
  /** Their "full" price, when none of the shops we matched asks it (untrueListPrice), and how many shops that is. */
  crossedOut?: number;
  shops?: number;
}

const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
/** "Free, 3 to 5 days" breaks after the comma, never inside the days. */
const Said = ({ text }: { text: string }) => text.split(", ").map((part, i, all) => <span key={part} style={{ display: "inline-block" }}>{part}{i < all.length - 1 && ","}&nbsp;</span>);
const unknown = (text: string) => text === UNSTATED || undefined;

export default function OfferCompare({ offers, prices, crossedOut, shops = 1 }: Props) {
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
      <p className="offers-answer">{whatItBuys(rows)}</p>
      {crossedOut && (
        <p className="offers-was">
          <s className="tnum">{usd(crossedOut)}</s>
          <span>is the full price their page shows. {shops > 1 ? `We matched it at ${shops} shops. None asks that.` : "The shop we matched asks less."}</span>
        </p>
      )}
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
                  <td data-better={r.better === "asking" || undefined} data-unknown={unknown(r.asking)}><Said text={r.asking} /></td>
                  <td data-better={r.better === "found" || undefined} data-unknown={unknown(r.found)}><Said text={r.found} /></td>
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
