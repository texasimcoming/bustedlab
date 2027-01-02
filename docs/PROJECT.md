# BustedLab: project memory

As of 2 October 2026, updated 26 December 2026. These are the owner's facts and decisions. Do not add claims here that the owner has not made.

## What it is

Scan a photo or a link, identify the product, find the cheapest verified price, and show a shareable card:

- a verdict card (BUSTED / OVERPRICED / FAIR PRICE), or
- a closest-match / cheapest-link card.

Google Lens already identifies products for free. The differentiator is the verdict (the markup against the source price) and the shareable card.

## Owner and money

- Solo 18-year-old founder, self-funded.
- The business must fund itself. Payouts go back into API credit until the balance reaches $50; after that, the owner decides.
- Anthropic is prepaid, so spend cannot exceed the loaded balance.
- Price: $4.99 one-time via Lemon Squeezy, about $4.24 net.
  - It is low on purpose (owner, January 2027): a fake price only works on people who cannot check it, so checking has to be within everyone's reach. Wherever the price is shown, that reason stands beside it, so it reads as the plan and never as need, a discount or a trick. The owner's line for it opens the film and is said again beside the price: "It is time to use technology right." The film says it, and so do the offer section, the payment sheet and the first question under the offer.
- Vercel Hobby is non-commercial by Vercel's terms. Upgrade to Pro after about 5 sales.
- Claude cost per scan, measured on the labelled set (runs 7 and 8): about $0.020 when Serper's Lens verifies the product, about $0.045 to $0.06 when the SerpApi escalation runs. Search adds about half a cent (Serper credits); SerpApi is free within its 250 a month.
  - $1 of daily budget is about 50 plain scans, or 17 to 22 escalated ones.
  - $5 of credit buys about 250 scans if none escalate, about 110 at $0.045 escalated, about 85 at $0.06; at the labelled set's mix (5 of 6 escalated, $0.041 on average) about 120.
  - `/api/stats` (scanCosts) and the weekly brief report the real split each week.
  - At $0.041 a scan, one $4.99 sale ($4.24 net) pays for about 103 scans. A buyer who scans more than that over their lifetime costs more than they paid.
- Commission on the cheaper listing (`src/lib/affiliate.ts`), off until its keys are set: eBay listings through eBay's own programme (`EBAY_CAMPAIGN_ID`), other shops through one network. It covers verdicts, closest matches and shared scans, says so beside the button, and cannot reach the engine. 11 of the 44 answers found in the stored evaluation runs were eBay listings. `deal_opened` counts the taps. Only a link a person taps may ever carry a commission: Phia was suspended from Impact.com in July 2026 for claiming sales it did not drive ([TechCrunch](https://techcrunch.com/2026/07/10/phia-accused-of-cookie-stuffing-taking-affiliate-credit-on-purchases-it-didnt-earn/)).

## Decided by the owner

Never change or remove these. If a change would touch one, flag it and ask.

- The scan counter floor and tick.
- The activity toasts.
- The stats-row floors.
- The illustrative reactions and the "What we catch" examples. They switch to real data at thresholds already coded.
- The hero line.
- The fair-use ceiling of 500 scans a day.
- The two-card design (verdict vs finder).
- The EXACT MATCH / VISUAL MATCH / LOOKALIKE labels.
- The sign-in and unlock flows.

## What we are for, and how it should feel

The owner's principles, December 2026:

- True value, not only a lower price. The same product for less, with worse quality, delivery or service, can be the worse buy, and then paying more makes sense. So a result also compares delivery, returns and reviews, as each shop states them, and says what the extra money buys (`src/lib/offer-facts.ts`, `src/components/OfferCompare.tsx`). What a shop does not state is shown as "Not stated", never guessed. Stars on a search result belong to the product across every shop, so only a shop's own page counts as its reviews.
- On the shopper's side against unfair prices, with a sharp tongue and a proof for every claim.
- Attract, do not push. The price is stated once, very large. No countdown, no stock warning, no crossed-out price of our own, and always a clear way to carry on for free (`src/components/PaywallModal.tsx`).
- Nothing generic, nothing that looks like AI or stock technology.

How that is applied:

- **Type:** Archivo, two cuts (`src/fonts/`). The narrow black one is for headlines, verdicts and prices; the text one is for everything else. No monospace, no wide-spaced capitals.
- **Colour:** near-black, white and one violet. Red, amber and green belong to verdicts and are used for nothing else. Flat surfaces: no glows, no gradients behind text, no corner brackets.
- **People:** nobody average looking. Anyone shown, in the film, on the site or in a post, is attractive and in the best possible picture, or there is no person in it.
- **Finding your way:** one bar with five places and one white button, a full-screen menu on a phone, and the same places in the footer (`src/components/SiteNav.tsx`, `src/components/SiteFooter.tsx`). Every width hangs on `--gutter`, `--rhythm` and `--wide` in `globals.css`. Words are the ones a shopper would use: "They ask", "Sells for elsewhere", never "record", "gap" or "source".
- **The card** (`src/lib/card-face.ts`, `card-slab.ts`, `engrave.ts`): a slab of glass, drawn live, with the product's picture cut at the honest price, to scale. The part somebody added is engraved line by line like a banknote: they are printing money, and this is how much. The woven figure behind the words is drawn from the scan's own two prices, so no two are alike. It lands once: a line of light reads the picture from the top, stops at the honest price, and the piece comes off. Two finishes, colour and black, and the person picks which to keep.
  - It is drawn again for each place instead of being resized: 2160 by 2700 for the camera roll and the feed, 1080 by 1920 for Stories, flat on white for paper, and a 1200 by 630 link preview under 300 KB, the size some chats refuse above (`card-preview.ts`). Without WebGL 2 the flat one is shown.
  - The engraving is why it works with the small pictures shops use (about 225 pixels): the lines are drawn, not enlarged. A product with no picture gets a banknote seal and its name.
- **Your cards** (`src/lib/my-cards.ts`, `src/components/MyCards.tsx`): every card a person gets stays on a shelf on the front page, with the total they now know not to pay. It is there only for somebody who has cards, holds 24, and lives in their browser: nothing about it is sent or counted. A fair price and a closest match add nothing to the total. `npm run check:my-cards` proves it.
- **Buying it:** the white button under the card opens the same product at the lower price. A used, refurbished or sold-out listing never supplies that price, and "In stock when we checked" is said only when the shop's page states it.
- **In a shop:** the camera reads the light, sharpness and distance before the shot, then asks what they are asking for it (`src/components/ShopCamera.tsx`). A typed price goes through `readAsked` in `src/lib/scan.ts` and the card says it was typed in by the person scanning. It gets its own page, kept out of search engines, and never enters a board, an average, a total or The Index: anyone can type any number. The camera starts in the money of the place the phone is in, and a currency nobody can name is no price.
- **Make them match it:** an exact match at an ordinary shop turns into a full-screen proof addressed to the seller, black on white, that one tap turns round for the person across the counter, or into a message to send (`src/components/MatchIt.tsx`, `src/lib/match-request.ts`). It accuses nobody and never appears for a lookalike or a wholesaler. `match_opened` and `match_won` count how often it is used and works; `npm run check:match-it` proves what it may say.
- **Warn the next buyer:** the same proof, as one ready comment the person can post where they saw the product (`src/components/WarnNext.tsx`, `warnComment`). Two prices, no shop named, no link, nobody accused, never for a typed price. The person posts it themselves, so it needs no platform's permission. `comment_copied` counts it.
- **Fake urgency, exposed:** `src/components/FakeOffer.tsx` shows three made-up sales tricks as made up. It appears by itself once every number on the page is real, and must not appear before: a page cannot call out invented figures while it shows any.

## Models and rules

- Sonnet 5.5 at low effort for the first read, the gate, the degraded gate and re-confirmation.
- Opus 5.5 for fallback and escalation.
- No sampling parameters. Adaptive thinking is always on. Read replies by block type.
- The rules live in `src/lib/model-rules.ts`.
- Same-market verdicts: a scan gets a verdict (BUSTED / OVERPRICED / FAIR PRICE) only when the source listing's price is in the same currency as the asking price (the screenshot's, or the scanned page's). A euro screenshot against a rupiah store, or a dirham one against a US listing, gets the cheapest-link card with the regional-shipping note and no verdict; both prices are still converted for display. Why: regional prices, VAT and shipping make a cross-border gap unreliable to accuse a seller on. See SAME-MARKET VERDICTS in `src/lib/scan.ts`.
- Prices are read by one parser (`parsePrice` in `src/lib/fx.ts`) wherever they come from: page meta tags, microdata and JSON-LD, Serper and SerpApi price strings, and the model's reads. A format that could mean two things is unreadable, never guessed: a missing price only costs a verdict, a wrong one makes a false accusation. Provider prices count only when the provider's text and its own extracted number agree. A currency that is written but not known ("199 kr") makes the price unreadable, never dollars.
- Plausible gap: no verdict when the asking price and the source price are more than 50 times apart, in either direction. The scan returns the cheapest-link card with a short note. A misread price is off by 100 or 1,000 times, not by a few percent. See PLAUSIBLE GAP in `src/lib/scan.ts`.
- Pages fetched on someone else's say-so (a pasted link, a store address read off a screenshot, a search result) go through `fetchPublic` in `src/lib/net-guard.ts`: http or https on the default port, no credentials, a public hostname whose every address is public, and redirects followed by hand, at most four, each hop checked. `npm run check:net-guard` proves it offline; run 11 proved it live (an http link redirected to https and the page was read).
- Free scans grow with sales (`src/lib/free-fund.ts`). `GLOBAL_DAILY_SCAN_CAP` (50) is what we pay for ourselves each day; past it, each sale opens 50 more for other people, about half of what the sale leaves us, and a refund takes them back. There is no daily ceiling on those unless `FUNDED_SCANS_PER_DAY` is set; the Anthropic credit loaded is the ceiling. A place is taken before a scan runs, so a crowd cannot pass the limit together, and is settled to what the scan cost. People asking for the same thing at the same moment share one scan. The watchdog tells the owner when 80% of the day's own scans are used. `npm run check:spike` proves it with a thousand people at once.
- The global daily cap on free scans fails closed: if Redis cannot be read, a free scan gets the "high demand" answer instead of running uncapped. Every other limit fails open. Paid scans sit outside the cap, but sessions and paid status live in Redis too, so while Redis is down a paid account cannot be confirmed and its scans stop as well.
- Link scans take the brand the page's own product data states (schema.org brand or product:brand, never "Generic" or "Unbranded"), and the match guards compare listings with it as with a brand read off a photo.
- Search: Serper is primary, SerpApi is the backup.
- Escalation policy: the cheapest provider first, the better one when the cheap one cannot verify. Serper's Lens answers first; when nothing it found survives the gate and the match guards, SerpApi's Lens is asked once, only while SerpApi is above its reserve with a known balance, never on a degraded day. See ESCALATION in `src/lib/scan.ts`.
- The seller being judged is never its own source (`src/lib/seller.ts`). Listings on the asking store's own site are set aside; if they are all there is, the scan returns a finder card that says so, never a verdict. Run 13 found this in 3 of 6 scans. The store is known by its address or, when an ad shows only a name, by that name, and one shop is recognised however it is written (another ending, Shopify's own domain, "Flowlife US"). A wrong hit costs a verdict; a miss accuses a shop with its own price.
- A store's own label on a factory product: when the brand read is the store's own name and none of at least 10 independent listings carries it, the label is set aside, at least two other sellers must match exactly, and the answer is capped at VISUAL MATCH with a note.
- Text searches go to the asking price's own market first (pounds to the UK, euros to the store's country or Germany), then the US, so more scans end in a same-currency verdict.
- The card says "Wholesale from" only when the source is a wholesale site (`sourceLabel` in `src/lib/verdict-copy.ts`), and "Sells for" everywhere else.
- "Would you pay it?" on every shared scan page is a real vote (`/api/vote`, `src/components/WorthIt.tsx`): the count is shown only after voting, and it is never seeded. `npm run check:vote` proves it.
- The scan screen shows only real work: the route streams the engine's own steps (`src/lib/live-events.ts`, `src/lib/live-client.ts`), chosen field by field. No model name, cost, query or free-text reason leaves the server. The last line is the same answer a plain request gets. `npm run check:live-scan` proves it.
- **The hall** (`src/lib/hall.ts`, `src/lib/gl.ts`): the scan happens inside the film's world, drawn live: thousands of products over black water, the person's photo as glass in the middle, the real listings coming forward and the ruled-out ones going under. The crowd behind them is scenery and nothing counts it. Without WebGL 2 the plain screen is shown; a slow phone gets fewer pixels, never fewer steps. The landing page's first screen looks into the same hall (`src/components/Market.tsx`), loaded after everything else. "How it works" (`src/components/HowItWorks.tsx`) is a scan in it that the visitor runs by scrolling, with our own pictures (`film/how_listings.py`) and a line that says so.
- **Your film** (`src/lib/your-film.ts`): any busted or overpriced verdict becomes a ten second upright clip in the same hall, drawn and recorded on the person's own device, with no shop named and nothing uploaded. `npm run check:your-film` proves what it may say.
- The screen (THE SCREEN in `src/lib/scan.ts`): Haiku 5.5 looks at a wave of three or more listings before the gate and may only set one aside; whatever it claims, Sonnet judges as if nobody had looked, so it cannot show a wrong product. On the 370 stored candidates it sends 52 on, and all 12 products the gate could confirm still are. A lookalike it set aside is judged after all when nothing was confirmed or when it would be a lower price. Estimated saving 10 to 20% of a scan's Claude cost (a gate call costs about $0.0045 before its first listing); its effect on speed is not measured yet. `GATE_SCREEN=off` turns it off.
- A product is remembered for a week, its price for an hour (`src/lib/identity-cache.ts`, `withCurrentPrice`). Another person's photo of it takes one confirmation, about $0.012 of Claude instead of $0.030, and past the hour the price is read again off the shop's page. Sold out, gone or unreadable: the scan searches from scratch.
- **The photo proof** (`src/lib/same-photo.ts`, THE PHOTO PROOF in `src/lib/scan.ts`): shops that resell one product reuse its picture, and two copies of a picture are proven the same by arithmetic, with no model. It proves the picture, not the product, so a listing is accepted without a model only when it is for sale, passes every match guard, and its name agrees on model, size, pack, colour and condition (`namesAgree`). Anything else goes to the gate as before.
  - Measured offline on 943 stored listing pictures (26 Dec 2026): about 440,000 pairs, 180 the same, 0 wrong. Of 127 same-photo pairs with different titles it accepted 39, all the same product, and sent 88 to the gate. In simulated phone screenshots it found 101 of 127, 0 wrong. 22 of 32 test products had one photo in use at two or more shops. Not measured live yet.
  - `PHOTO_PROOF=off` turns it and the photo memory off. `npm run check:same-photo` proves both.
- **The photo memory** (`src/lib/photo-memory.ts`): once a picture is proven, the next link scan of any shop using it needs no search and no model. Every scan adds the prices it saw under that photo, so the evidence grows ("One photo. Five prices.", `src/components/SamePhoto.tsx`). A shop another visitor scanned is counted without its name, and never below the found price.
- **Learning from a mistake:** a "Wrong product?" report drops the stored answer, and for a week no memory or photo proof leads to that listing: it is searched and judged afresh. A report is a doubt, not a ruling, because a busted seller can send one too.
- **The brain** (`src/lib/brain.ts`): Sonnet 5.5 at low effort writes the card's line, the answer to a seller, the message and the comment, each for the scan in front of it. It gets only what the scan measured, and code reads every answer before anyone sees it (`refuse`). A price must be a price we have and a count a count we have; an accusation, a threat, a link, a dash or an unmeasured claim throws the answer away. The words written ahead are then used, as they are when the model is down or the day's budget is no longer in full mode. `LIVE_WORDS=off` turns it off. `npm run check:brain` proves it.
- **If they argue** (`src/components/Argue.tsx`, `/api/counter`): the person types what the seller said, in any language, and gets words to say back. It names no figure at the first refusal, uses exact figures after it, gives the seller what is true, and never denies that a machine helped. Facts come from the stored scan, never from the browser. Limits: 40 a scan, 40 an hour from one address, `LIVE_REPLIES_PER_DAY` (600). `counters` in `src/lib/match-request.ts` are the written fallback.
  - Measured offline (26 Dec 2026, a Sonnet stand-in, not the live API): 26 of 26 answers and 59 of 60 card lines passed the code's reading. Not measured on real sellers. Estimated cost about half a cent each.
- **It learns** (`src/lib/seller-lessons.ts`): "Did they match it?" counts which kind of answer worked on which kind of excuse. A pair is taught only after 20 talks. Two labels and a count are kept: no words, shop or person.
- **Who it writes for** (`src/lib/audience.ts`, [docs/AUDIENCE.md](AUDIENCE.md)): the place the words will be read in and the browser's language. It never guesses a person's age, gender or income. For euros and pounds it knows what the law already gives a buyer.
- **The Studio** (`/studio`, `src/lib/campaign.ts`, `src/components/Studio.tsx`): where posting is run from, on a phone. It opens with the operator token (`ANALYTICS_TOKEN`), typed once on each device. Each catch becomes one post: the ten second film with an opening line on it, and different words for TikTok, Instagram, YouTube and X. Every word passes the same reading as the card's line (`refuse`), no shop is named, and a fair price, a typed price or an unconfirmed match is never posted. It publishes nothing itself: posting by machine needs the owner's own accounts and each platform's approval. `npm run check:campaign` proves it.
- **It learns what makes people stay** (`nextHook`): the opening line is the one thing tested. The owner types the views a post got, each is measured against that account's own usual, and the next openings are drawn from the results (Thompson sampling): what works is used more, everything still gets a turn, never three alike in a row. Not measured on real posts yet.
- **The hunt** (`src/lib/hunt.ts`, `.github/workflows/hunt.yml`): the machine looks for overpriced products by itself, so there is something true to post before anyone visits. It reads shop pages and the going price with no model, and spends a scan only where a page asks at least 1.35 times the going price. Off until `HUNTS_PER_DAY` is set, and that number is the day's ceiling. Estimated at about 7 search credits a hunt plus about 4 cents of Claude when it scans; not measured live. What it finds is in the ledger marked as ours and counts as no visitor's scan.
- **A scan for a friend** (`src/lib/invites.ts`): when a friend opens a shared scan and scans something, the person who shared gets one free scan back that day, at most five, inside the same daily limits.
- **Their crossed-out price** (`listPriceOn`, `untrueListPrice` in `src/lib/offer-facts.ts`): read off the asking shop's page and shown only when no shop we matched asks it. It says that and no more: it does not call the discount fake.
- **The written voice** (`src/lib/verdict-voice.ts`): the fallback lines. One is offered only when it is true of that scan, and the last lines said anywhere on the site are not said again until others have had their turn (`src/lib/remark-memory.ts`). The line is stored with the scan, so its page says what the person saw. `npm run check:content` reads every one.
- Match guards (`src/lib/match-guards.ts`) hold every gate answer in code. "Exact" and "likely" are refused when:
  - a brand read off the photo is missing from the listing;
  - no brand was read and the answer is "likely" (only "exact" counts then);
  - the listing sells a part or one piece of the product;
  - the read names a model the listing lacks;
  - the gate names no tie (logo, printed text, distinctive part, or the identical photo);
  - the gate's own reason says the page sells nothing;
  - the listing's link is a collection, category or brand page, not one product's page (run 10: "exact" on Stanley's "New Arrivals" page).

## Research, October 2026

- **Google:** its Shopping Graph holds 60B+ listings, and Google ships price tracking and a smart cart (Google I/O 2026).
- **Gemini's free tier** may use inputs to improve Google products and lets human reviewers read them. Never send user photos to a free tier.
- **Search APIs:**
  - Serper costs about $0.001 per credit, with 2,500 free credits. A scan uses 4.5 on average (runs 13 to 15), so the free credits are about 550 scans; the hourly watchdog warns under 1,000 left.
  - SerpApi costs about $0.015 per search, with 250 free a month.
- **Voyage multimodal embeddings:** a free allowance of roughly tens of thousands of images, then about a tenth of a cent each.
- **Anthropic's connector directory portal** opened on 25 Sept 2026 for anyone on a paid Claude plan (claude.ai/directory/manage).
- **Anthropic prices (checked 9 Oct 2026, platform.claude.com pricing page):** Opus 5.5 $4 / $20 per million tokens, Sonnet 5.5 $2 / $10, Haiku 5.5 $0.10 / $0.50 (prompts up to 100K tokens). Cache reads 0.05x input on Opus 5.5 and Sonnet 5.5, 0.1x on Haiku 5.5; 5-minute cache writes 1.25x. Batch is 50% off but asynchronous, so it does not fit a live scan.
- **Upstash free tier:** 500,000 commands a month, then pay as you go at about $0.20 per 100,000 (Upstash's own blog). A landing visit costs about 16 to 20 commands in production (measured locally: 36 without the CDN-cached leaderboard).
- **Vercel Hobby:** 1M function invocations and 4 CPU-hours a month; going over pauses the feature for up to 30 days. Non-commercial only. Pro is $20 a month.
- **Lemon Squeezy:** 5% + 50c per sale, +1.5% international, +1.5% PayPal. Payouts on the 1st and 15th, $50 minimum; US bank payouts free, 1% outside the US (docs; the pricing page was not reachable from the sandbox).
- **SerpApi:** free plan 250 searches a month; cached searches (the same Lens query again within its cache window) are free.
- **WhatsApp link previews** fail silently above about 300 KB (widely reported, undocumented). The preview images here are 72 to 81 KB.
- **API credit inside a Claude plan (read 26 Dec 2026):** Max includes $100 a month and Ultra $200, for the Claude API in one linked Console organization; it does not roll over, the link cannot be changed without support, and it must be the organization that holds the site's key ([Anthropic](https://support.claude.com/en/articles/17154008-monthly-api-credits-for-max-ultra-and-team-plans)). At $0.041 a scan that is about 2,400 or 4,900 scans a month. The owner's plan includes $200. With `MONTHLY_CREDIT_USD=200` and `CREDIT_RENEWS_ON_DAY` set, free scans draw on one monthly pot of about 3,650 (three quarters; the rest is kept for buyers), up to half of what is left on any one day, never under `GLOBAL_DAILY_SCAN_CAP`. The [credit terms](https://www.anthropic.com/legal/credit-terms) say nothing against business use, and that credits may not be passed on or sold.
- **Haiku 5.5 as the gate: rejected (run 11, 9 Oct 2026).** It would cut the gate, about 83% of a scan's Claude cost, by about 20 times. Replayed on all 370 stored candidates for $0.046: the guards held 11 of its 12 wrong claims, but one was still shown (a Taobao "Stanley Shaker Cup" passed as likely on the Stanley logo), and on run 6's 89 hard candidates it kept 6 right matches against Sonnet 5.5's 11. Zero wrong products comes first, so the gate stays on Sonnet. Re-test any new small model the same way: a `replay` with `model` in `evals/run.json`; `npm run check:match-guards` reports it as a trial, head to head with the shipped gate.
- **Sovrn Commerce and Skimlinks** auto-convert outbound links, and each reviews the site first.
  - Sovrn: install, generate clicks, then about 5 business days. Independent sources say new or small sites are often declined.
  - Skimlinks reportedly keeps about 25% and pays on long terms (secondary sources).

- **Runs 12 and 13 (26 Dec 2026):** six real small-store pages on the engine then live, about $0.19 of Claude: 5 right products, 1 miss (a scalp massager confirmed but with no price found), 0 wrong products, 7.7 to 28.1 seconds. Two busts: a humidifier asked at $149.95 and found at $48.88 (207%), a neck relaxer $50.49 against $17.99 (181%). The miss and the self-sourced answers are fixed offline; the fixes are not yet measured live.
- **Runs 14 and 15 (26 Dec 2026):** six scans of one viral product, the astronaut star projector, on the engine then live, about $0.18 all-in: 0 wrong products, 2 with nothing found, 3 right products that were the asking shop's own listing (the flaw the seller guard fixes; not yet live), and 1 bust. The bust is the introduction film's and the landing page's example: asked at $59.99, the same figure at another shop for $34.00, matched exact, 76% markup, $25.99 apart, 15.1 seconds, $0.026. Checked by hand the same day: same mould, same 125 by 85 mm, same photos. The lower price is another shop's, not a wholesaler's, and both are before shipping, so nothing may call it "the source" or "wholesale", and no shop is named.
- **Market, December 2026** (figures from search extracts; open the page before publishing any number):
  - US social commerce passes $100B in 2026 ([eMarketer](https://emarketer.com/content/us-social-commerce-forecast-2026)); 63% of Gen Z say they stopped buying on TikTok Shop ([eMarketer](https://www.emarketer.com/content/gen-zers-say-they-re-pulling-back-tiktok-shop)).
  - Direct rivals are small: IsItDropshipped, DropExpose, ShopSaver, DropSpot. Detecting a dropshipper is common; a provable verdict on a shareable card is not.
  - The EU charges a flat 3 euro duty on low-value parcels since 1 July 2026 ([European Commission](https://taxation-customs.ec.europa.eu/news/guidance-and-legal-text-temporary-flat-fee-low-value-imports-which-will-apply-until-1-july-2028-2026-06-08_en)), and the US duty exemption for small parcels is suspended ([KPMG](https://kpmg.com/us/en/taxnewsflash/news/2026/08/us-trade-court-ieepa-de-minimis-treatment.html)), so a source price abroad is not the landed price.

## Roadmap, with gates

Each phase moves on only when its gate is met and its cost is funded by revenue.

- **Phase 0:** live (this work).
- **First sale:** by a friend, not on the owner's own card. Lemon Squeezy's approval email forbids self-purchases.
- **Phase 1:** first revenue.
  - Organic posting from the weekly content pack.
  - Watch the funnel.
  - Apply to Sovrn Commerce and Skimlinks once the site is live.
- **Phase 2:** after about 10 real stranger scans. All measured on real scans and the "wrong product?" labels:
  - rank candidates with image embeddings before the Claude gate;
  - a Lens-first shortcut when exact matches agree;
  - an AliExpress/Alibaba source-price layer via Serper (the original anti-dropshipping thesis);
  - a spend cap that rises with trailing revenue.
- **Phase 3:**
  - a Claude connector with an MCP App that renders the verdict card;
  - then ChatGPT;
  - starting with link and text inputs and a capped free allowance.

## Tagging links (for the funnel by channel)

Each browser count carries one channel word (`src/lib/source.ts`). Tag every link you post so it is counted right: the TikTok bio `https://bustedlab.com/?utm_source=tiktok`, an Instagram Story sticker `?utm_source=instagram`, X `?utm_source=x`. Share links from the result screen carry `?ref=share` already. `/api/stats` returns `bySource`, and the weekly brief has "Where visits came from".

## Example photos: the shot list

The landing page's hero and price tower read the first entry in `src/content/examples.ts`. It is the star projector, a scan the live engine ran (run 15); its pictures are renders of our own model of it. The hero's phone and the tower are pictures of that example (`film/hero.py`, `film/tower.py`), so a new first entry needs both rendered again. For each new example: one product you own, bought cheaply, with its two prices verified by you (the asking price on an ad or shop listing, and the source price on a wholesale listing for the same configuration).

- **Products:** an LED light therapy face mask (`led-face-mask`), an electric scalp massager (`scalp-massager`), a galaxy star projector night light (`star-projector`), a USB portable blender (`portable-blender`), a posture corrector brace (`posture-corrector`).
- **Framing:** square, at least 2400 px, the product about 60% of the frame's width, centred, held or used by one hand to show its size. Keep everything important in the middle band: phones crop the top and bottom fifth.
- **Background:** plain matte charcoal or a dark desk. No props. Turn brand names away from the camera.
- **Light:** one soft light from above and front-left (a window, or a lamp bounced off the ceiling), a white card opposite. No flash, no filters, no retouching beyond crop and exposure.
- **Files:** `public/demo/<id>-480.webp`, `-720.webp`, `-960.webp` (square), and `<id>-150.webp` for the card's thumbnail, next to the original `public/demo/<id>.jpg`, as the first example has them.
- **Entry:** add `{ id, title, label, asking, source, photo, thumb }` to `examples.ts`. The markup, the gap and the verdict are computed by `calculateVerdict`, so they cannot disagree with the engine.

## Rollback plan

- **A bad deploy:** in Vercel, Deployments, open the last good production deployment and choose "Promote to Production" (instant, no rebuild). Then revert the merge on GitHub (`git revert -m 1 <merge sha>`) through a PR so main matches what is live.
- **How you know:** the watchdog runs after every production deploy (diagnose when runtime code changed) and every hour, and opens a "watchdog" issue that mentions the owner when anything fails.
- **Spend running away:** set `DAILY_MODEL_BUDGET_USD` lower, or `GLOBAL_DAILY_SCAN_CAP` to 0 to pause free scans, in Vercel's environment variables, then redeploy. The Anthropic balance is prepaid, so it is the final ceiling.
- **Redis down:** every scan pauses (the free cap fails closed, and a paid account cannot be confirmed); landing pages keep working. Running out of Upstash's free 500,000 commands a month has the same effect, so a pay-as-you-go plan with a budget cap is the guard.

## Lessons

- **Stubbed tests hide real failures.** Tests that stubbed the Claude API hid a real 400 (temperature on Opus 5) behind silent failures. After any model or parameter change, run `/api/diagnose` and keep failures loud.
- **Verify request rules in Anthropic's docs.**
- **Spend caps.** Set a spend cap before any live run, and never exceed it.
- **Evaluation scans never touch public data.**
- **All changes go through a PR.** Never push a zip to main.
- **No test purchase with the owner's card.**
- **Every URL from outside is hostile until checked.** Link scans fetched any address with redirects followed; the image proxy had been guarded since the start, the page fetch had not. One guard now covers both kinds of fetch.
- **A cap that fails open is not a cap.** The free-scan cap is the one limit that fails closed.
- **A model's "match" is a claim, not a fact.** The gate called lookalikes "exact" or "likely" on shape and colour alone, and once answered "exact" on a page it had itself described as an article. Match rules are enforced in code on every answer, and measured against every stored labelled result (`npm run check:match-guards`). Zero wrong products labelled exact or likely comes first; the recall it costs is reported plainly.

## How to report to the owner

- Plain English.
- One objective recommendation, with its cost and evidence.
- No menus of options.
- No re-litigating decided items.
