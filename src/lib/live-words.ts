/** The asking price as the seller showed it, in its own currency: "$99.99", "€89.95". */
export function formatAsking(price: number | null, currency: string): string {
  if (!price) return "";
  const code = /^[A-Z]{3}$/.test(currency) ? currency : "USD";
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: code }).format(price);
  } catch {
    return `${price} ${code}`;
  }
}
