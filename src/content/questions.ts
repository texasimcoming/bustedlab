/**
 * The questions under the offer. Every answer restates something the product
 * already does or the policies already say; change it there first.
 */
export interface Question { q: string; a: string; link?: { href: string; label: string } }

export const QUESTIONS: Question[] = [
  { q: "Why is it only $4.99?", a: "You might think a machine like this would cost a fortune. We set it low on purpose: the truth about a price should not belong only to people who can pay for it. When everyone can check, prices have to be honest." },
  { q: "What do I need to scan something?", a: "The thing in front of you, a screenshot, or a product link. For a verdict it needs their asking price: in the shot, or typed in." },
  { q: "What if it cannot find the product?", a: "It says so. No number is shown, because no number was earned. If all it finds is a lookalike, you get that price, labelled as a lookalike." },
  { q: "How unlimited is unlimited?", a: "Scan as much as you like. There is a fair-use ceiling of 500 scans a day, and nothing ever renews.", link: { href: "/terms", label: "Terms" } },
  { q: "What happens to my photo?", a: "It is used to find the product, and our temporary copy is deleted once the search is done. It is never put in our database.", link: { href: "/privacy", label: "Privacy" } },
];
