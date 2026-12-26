# Production eval, run 14

https://www.bustedlab.com, 2026-12-26T14:11:47.531Z to 2026-12-26T14:13:05.250Z. The astronaut galaxy projector, as four small stores sell it: the product for the introduction film, on the engine now live. Both prices in the film come from here. Hard cap $0.25 all-in.

Spend this run: $0.1227 (Claude $0.0967, search $0.0260). All runs: $7.4691 of the $25 cap.

## Photos

| case | source | license | size | note |
|---|---|---|---|---|
| dl-astro-enca-1 | [Astronaut Galaxy Projector  / Rechargeable Galaxy Star Light](https://www.encalife.com/products/astronaut-galaxy-projector-rechargeable-galaxy-star-light) | listing | 1080x2340 | screenshot at $69.99 |
| dl-astro-enca-2 | [Astronaut Galaxy Star Projector / LED Light Nebula Lamp](https://www.encalife.com/products/astronaut-galaxy-star-projector-led-light-nebula-lamp) | listing | 1080x2340 | screenshot at $59.99 |
| dl-astro-fly-1 | [Astronaut Galaxy Projector](https://www.flylilylighting.com/products/astronaut-galaxy-projector) | listing | 1080x2340 | screenshot at $59.99 |
| dl-astro-fly-2 | [FlyLily Astronaut Galaxy Light Projector / Astronaut Star Pr](https://www.flylilylighting.com/products/astronaut-star-projector) | listing | 1080x2340 | screenshot at $49.99 |

## Scans

Free allowance seen from this runner's address: 2 before, 2 after (an evaluation scan must not use it). SerpApi searches left after: unknown.
Scan step spend, all-in: $0.1227 of its $0.25 cap.

| case | kind | intent | class | confidence | mode | engine | SerpApi escalation | shown | ms | $ all-in | $ model | Serper credits | SerpApi | cache read / written | calls reading |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| dl-astro-enca-1 | store-label gadget, dollar price | verdict | **correct exact** | exact | FINDER | lens_serper+escalated_serpapi | ran: 31 new, exact, used | Astronaut Galaxy Projector / Rechargeable Galaxy Star Light  | 21110 | 0.0487 | 0.03573 | 3 | 1 | 5912 / 1478 | 4 of 5 |
| dl-astro-enca-2 | store-label gadget, dollar price | verdict | **miss** (no match) | unverified | UNRESOLVED | none | not needed | Product not identified | 12203 | 0.0285 | 0.023485 | 5 | 0 | 2956 / 1478 | 2 of 3 |
| dl-astro-fly-1 | store-label gadget, dollar price | verdict | **correct exact** | exact | FINDER | lens_serper+priced_page | not needed | Astronaut Galaxy Projector - FlyLily | 10307 | 0.0175 | 0.014505 | 3 | 0 | 1478 / 1478 | 1 of 2 |
| dl-astro-fly-2 | store-label gadget, dollar price | verdict | **correct exact** | exact | FINDER | lens_serper+priced_page | not needed | FlyLily Astronaut Galaxy Light Projector / Astronaut Star .. | 14848 | 0.0280 | 0.023009 | 5 | 0 | 2956 / 1478 | 2 of 3 |

Totals: correct exact 3, miss 1.

Engine time per scan: median 13302 ms, p90 20723 ms, max 20723 ms.
Thinking tokens per call (approx.): mean 100, median 100, over 13 calls.

| layer | total ms | scans | mean ms |
|---|---|---|---|
| model:extraction | 6684 | 4 | 1671 |
| model:gate | 29809 | 4 | 7452 |
| search:lens | 13692 | 4 | 3423 |
| search:shopping | 1569 | 2 | 785 |

| model@effort:layer | calls | mean ms | mean thinking | $ total |
|---|---|---|---|---|
| claude-sonnet-5-5@low:extraction | 4 | 1671 | 75 | 0.0287 |
| claude-sonnet-5-5@low:gate | 9 | 3312 | 111 | 0.0680 |

