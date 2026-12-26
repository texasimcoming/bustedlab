# Production eval, run 13

https://www.bustedlab.com, 2026-12-26T13:00:38.869Z to 2026-12-26T13:02:38.241Z. Baseline: six real small-store gadget pages, as a shopper would screenshot them, on the engine now live. What stops a factory item sold under a store's label from being caught. Hard cap $0.45 all-in.

Spend this run: $0.1890 (Claude $0.1490, search $0.0400). All runs: $7.3464 of the $25 cap.

## Photos

| case | source | license | size | note |
|---|---|---|---|---|
| dl-neck-cloud | [RESTCLOUD Neck and Shoulder Relaxer, Cervical Traction Devic](https://underyours.com/products/restcloud-neck-and-shoulder-relaxer-cervical-traction-device-for-tmj-pain-relief-and-cervical-spine-alignment-chiropractic-pillow-neck-stretcher-blue) | listing | 1080x2340 | screenshot at $50.49 |
| dl-gravity-humidifier | [Artistic Anti Gravity Humidifier And Night Light](https://www.brookstone.com/products/artistic-anti-gravity-humidifier-and-night-light) | listing | 1080x2340 | screenshot at $149.95 |
| dl-gravity-clock | [Anti Gravity Water Clock](https://sharperimage.com/products/anti-gravity-water-clock) | listing | 1080x2340 | screenshot at $99.99 |
| dl-sunset-lamp | [Smart Bluetooth Sunset Projector Lamp – 16-Color LED Rainbow](https://thekawaiishoppu.com/products/smart-bluetooth-sunset-projector-lamp-16-color-led-rainbow-night-light) | listing | 1080x2340 | screenshot at $19.99 |
| dl-scalp-massager | [Electric Scalp Massager Rechargeable Head Mssager IPX7 Water](https://shop.simon.com/products/electric-scalp-massager-rechargeable-head-mssager-ipx7-waterproof-dog-cat-massager-with-red-light-3-modes-3-types-of-massage-claws-for-men-women-elders) | listing | 1080x2340 | screenshot at $70.30 |
| dl-posture | [UPRIGHT GO 2™](https://get.uprightpose.com/products/upright-go2) | listing | 1080x2340 | screenshot at $79.00 |

## Scans

Free allowance seen from this runner's address: 2 before, 2 after (an evaluation scan must not use it). SerpApi searches left after: unknown.
Scan step spend, all-in: $0.1890 of its $0.45 cap.

| case | kind | intent | class | confidence | mode | engine | SerpApi escalation | shown | ms | $ all-in | $ model | Serper credits | SerpApi | cache read / written | calls reading |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| dl-gravity-humidifier | store-label gadget, dollar price | verdict | **correct exact** | exact | VERDICT | generic_serper | ran: 22 new, unverified, used | Humidifier Anti Gravity Led Night Light Water Droplet Reflux | 28149 | 0.0652 | 0.048228 | 7 | 1 | 8868 / 1478 | 6 of 7 |
| dl-scalp-massager | store-label gadget, dollar price | verdict | **miss** (no match) | unverified | UNRESOLVED | none | not needed | Product not identified | 11325 | 0.0271 | 0.022139 | 5 | 0 | 2956 / 1478 | 2 of 3 |
| dl-gravity-clock | store-label gadget, dollar price | verdict | **correct exact** | exact | FINDER | lens_serper+priced_page | not needed | Anti Gravity Water Clock - Sharper Image | 7722 | 0.0177 | 0.014695 | 3 | 0 | 1478 / 1478 | 1 of 2 |
| dl-sunset-lamp | store-label gadget, dollar price | verdict | **correct exact** | exact | FINDER | lens_serper+priced_page | not needed | Smart Bluetooth Sunset Projector Lamp - 16-Color LED Rainbow | 8330 | 0.0176 | 0.014595 | 3 | 0 | 1478 / 1478 | 1 of 2 |
| dl-neck-cloud | store-label gadget, dollar price | verdict | **correct exact** | exact | VERDICT | lens_serper+priced_serper | not needed | RESTCLOUD Neck and Shoulder Relaxer, Cervical Traction Devic | 16703 | 0.0353 | 0.028272 | 7 | 0 | 4434 / 1478 | 3 of 4 |
| dl-posture | store-label gadget, dollar price | verdict | **correct exact** | exact | FINDER | lens_serper+priced_page | not needed | UPRIGHT GO 2™ - GetUprightpose | 13433 | 0.0261 | 0.021085 | 5 | 0 | 2956 / 1478 | 2 of 3 |

Totals: correct exact 5, miss 1.

Engine time per scan: median 13011 ms, p90 27784 ms, max 27784 ms.
Thinking tokens per call (approx.): mean 94, median 99, over 21 calls.

| layer | total ms | scans | mean ms |
|---|---|---|---|
| model:extraction | 11321 | 6 | 1887 |
| model:gate | 41288 | 6 | 6881 |
| search:lens | 16827 | 6 | 2805 |
| search:shopping | 8393 | 4 | 2098 |

| model@effort:layer | calls | mean ms | mean thinking | $ total |
|---|---|---|---|---|
| claude-sonnet-5-5@low:extraction | 6 | 1887 | 78 | 0.0433 |
| claude-sonnet-5-5@low:gate | 15 | 2753 | 101 | 0.1057 |

