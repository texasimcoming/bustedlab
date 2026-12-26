/**
 * One photo, every price it is sold at.
 *
 * Shops that resell the same thing use the same picture, and that can be
 * measured: the listings here were laid over the scanned photo and are the
 * same photograph (THE PHOTO PROOF in src/lib/scan.ts). It is the one part of
 * a verdict anybody can check with their own eyes, so it is shown as a price
 * ladder and nothing more. Every scan of the photo adds the prices it saw
 * (notePhotoPrices in src/lib/photo-memory.ts), so the ladder grows.
 */
const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const COUNT = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const SHOWN = 6;

export default function SamePhoto({ shops, asking, image }: { shops: { site: string; price: number }[]; asking?: number; image?: string }) {
  const rows = [...shops.map((s) => ({ ...s, you: false })), ...(asking ? [{ site: "What you were asked", price: asking, you: true }] : [])];
  const prices = new Set(rows.map((r) => r.price)).size;
  if (prices < 2) return null;
  const top = Math.max(...rows.map((r) => r.price));
  // The cheapest shops and what was asked are the point; the middle can go.
  const kept = [...rows.filter((r) => !r.you).slice(0, SHOWN - (asking ? 1 : 0)), ...rows.filter((r) => r.you)].sort((a, b) => a.price - b.price);
  return (
    <section className="twins" aria-label="Every price this photo is sold at">
      <div className="twins-top">
        {/* The matched listing's own picture, already proxied. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {image && <img src={image} alt="" width={72} height={72} />}
        <h2 className="offers-title">One photo.<br />{COUNT[prices] ?? prices} prices.</h2>
      </div>
      <ol>
        {kept.map((r) => (
          <li key={`${r.site} ${r.price}`} data-you={r.you || undefined}>
            <span>{r.site || "Another shop, scanned here"}</span><b className="tnum">{usd(r.price)}</b>
            <i aria-hidden="true" style={{ width: `${Math.max(4, (r.price / top) * 100)}%` }} />
          </li>
        ))}
      </ol>
      <p className="offers-note">Laid over each other, these shops&apos; pictures are the same photograph. Prices as each shop listed them this week.</p>
    </section>
  );
}
