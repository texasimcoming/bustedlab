# Who we talk to, and how

Read on 26 December 2026 from search extracts. Open the page before publishing any number. Where a figure decides how the machine writes, it is used as an instruction in `src/lib/audience.ts`.

One rule above the rest: **we never guess who a person is.** No age, no gender, no income. The machine knows the place the words will be read in (one word, `src/lib/source.ts`) and the language the phone is set to. This page says how people in each place read.

## The groups

| Who | What is known | What it means here |
| --- | --- | --- |
| **Gen Z** (about 14 to 29) | 73% discover products mainly on social media ([Salsify 2026](https://www.salsify.com/hubfs/2026/Salsify%202026%20Consumer%20Research%20Executive%20Summary.pdf)). 38% have bought through TikTok Shop, against 11% of boomers; 53% name reviews and comments from other buyers among the top reasons to buy something promoted there ([First Insight](https://chainstoreage.com/first-insight-legacy-brands-matter-less-gen-z-heres-what-does-matter)). 93% say brands must be honest ([Merca2.0, on Statista](https://www.merca20.com/honesty-trumps-humor-in-branding-93-of-gen-z-consider-it-important-for-brands-to-tell-the-truth/)); 20% think less of a brand that borrows their slang ([Merca2.0](https://www.merca20.com/marketing-that-attempts-to-speak-like-generation-z-can-backfire-one-in-five-young-people-rejects-brands-that-use-their-language/)). | Proof first, joke second. Dry, never "fellow kids". They already know about dupes, so the card is evidence, not news. The comment under the video matters more than any ad of ours. |
| **Millennials** (about 30 to 45) | 67% discover on social media (Salsify). 60% have left a brand after a bad experience, like Gen Z's 59% ([SAP](https://emarsys.com/learn/blog/generational-marketing/)). Among the most likely to mix shops and online ([ICSC and McKinsey, via ClickPost](https://www.clickpost.ai/en-us/blog/online-vs-in-store-shopping-statistics)). | They buy for a household. What the extra money buys (delivery, returns) matters as much as the gap, and the camera works in the shop they stand in. |
| **Gen X** (about 46 to 61) | Discover in physical shops (61%) and on marketplaces (60%) about equally (Salsify). | Plain words, the price large, no irony that can be misread. The camera and "Make them match it" are their features. |
| **Boomers** (62 and up) | 63% shop mostly in shops (ICSC and McKinsey). 60% prefer marketplaces to discover (Salsify). 33% trust a brand for its quality, the lowest of all. | They are often reached by someone younger: the card arrives in the family chat. It must be readable without knowing what the site is. |

Not found: a reliable split by age of who compares prices, or who cares about delivery and returns. Our own counts will answer that by channel (`bySource` in `/api/stats`).

## What a shop owes every buyer anyway

Used by the negotiator when a seller offers the law as a favour.

- EU: a free 2 year minimum guarantee on goods, in a shop or online ([Your Europe](https://europa.eu/youreurope/citizens/consumers/shopping/guarantees/index_en.htm)).
- EU: an online purchase can be cancelled within 14 days without a reason, with exceptions such as opened sealed goods ([Your Europe](https://europa.eu/youreurope/citizens/consumers/shopping/returns/index_en.htm)).
- EU: an announced discount is counted from the lowest price that shop asked in at least the 30 days before, confirmed by the Court of Justice on 26 September 2024 ([press release](https://curia.europa.eu/jcms/upload/docs/application/pdf/2024-09/cp240152en.pdf)). Goods new to the market and goods that spoil can differ.
- UK: an online order can be cancelled up to 14 days after delivery ([GOV.UK](https://www.gov.uk/online-and-distance-selling-for-businesses)).

## What is known about haggling

- The first number on the table pulls the deal towards it ([Program on Negotiation, Harvard](https://www.pon.harvard.edu/daily/business-negotiations/making-the-first-move-2)). The found price is ours, so it is not given up at the first no.
- An exact figure pulls harder than a round one ([same](https://www.pon.harvard.edu/daily/dealmaking-daily/negotiation-research-can-use-effective-first-offer-strive-precision-nb)). So the machine says $74, not $75.
- Pushing an anchor hard makes the other side less willing to deal again ([Cambridge](https://www.cambridge.org/core/product/F38433715E3D9D74BF5ACFCE6869BE83/core-reader)). So it stays warm, concedes what is true, and leaves the door open.
- These are mostly laboratory studies. What works on real sellers is counted by our own outcomes (`src/lib/seller-lessons.ts`).
