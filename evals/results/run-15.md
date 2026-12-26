# Production eval, run 15

https://www.bustedlab.com, 2026-12-26T14:18:52.942Z to 2026-12-26T14:19:32.803Z. The seated astronaut projector on plain-white photos of one listing: does a cheaper identical one have a priced listing? For the introduction film. Hard cap $0.15 all-in.

Spend this run: $0.0610 (Claude $0.0530, search $0.0080). All runs: $7.5301 of the $25 cap.

## Photos

| case | source | license | size | note |
|---|---|---|---|---|
| dl-astro-enca-3 | [Astronaut Galaxy Star Projector / LED Light Nebula Lamp](https://www.encalife.com/products/astronaut-galaxy-star-projector-led-light-nebula-lamp) | listing | 1080x2340 | screenshot at $59.99 |
| dl-astro-enca-4 | [Astronaut Galaxy Star Projector / LED Light Nebula Lamp](https://www.encalife.com/products/astronaut-galaxy-star-projector-led-light-nebula-lamp) | listing | 1080x2340 | screenshot at $59.99 |

## Scans

Free allowance seen from this runner's address: 2 before, 2 after (an evaluation scan must not use it). SerpApi searches left after: unknown.
Scan step spend, all-in: $0.0610 of its $0.15 cap.

| case | kind | intent | class | confidence | mode | engine | SerpApi escalation | shown | ms | $ all-in | $ model | Serper credits | SerpApi | cache read / written | calls reading |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| dl-astro-enca-3 | store-label gadget, dollar price | verdict | **correct exact** | exact | VERDICT | lens_serper+priced_page | not needed | Astronaut Starry Sky Projector LED Galaxy Night Light | 15065 | 0.0256 | 0.022585 | 3 | 0 | 2956 / 1478 | 2 of 3 |
| dl-astro-enca-4 | store-label gadget, dollar price | verdict | **miss** (no match) | unverified | UNRESOLVED | none | not needed | Product not identified | 14701 | 0.0354 | 0.030436 | 5 | 0 | 4434 / 1478 | 3 of 4 |

Totals: correct exact 1, miss 1.

Engine time per scan: median 14938 ms, p90 14938 ms, max 14938 ms.
Thinking tokens per call (approx.): mean 106, median 114, over 7 calls.

| layer | total ms | scans | mean ms |
|---|---|---|---|
| model:extraction | 2480 | 2 | 1240 |
| model:gate | 15233 | 2 | 7617 |
| search:lens | 9389 | 2 | 4695 |
| search:shopping | 827 | 1 | 827 |

| model@effort:layer | calls | mean ms | mean thinking | $ total |
|---|---|---|---|---|
| claude-sonnet-5-5@low:extraction | 2 | 1240 | 76 | 0.0144 |
| claude-sonnet-5-5@low:gate | 5 | 3047 | 118 | 0.0386 |

