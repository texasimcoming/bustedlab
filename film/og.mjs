// The picture a shared link shows: node film/og.mjs. Needs Playwright. Kept well under 300 KB for WhatsApp.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = path.join(import.meta.dirname, "..");
const data = (f, t) => `data:${t};base64,${fs.readFileSync(path.join(root, f)).toString("base64")}`;
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(`<style>@font-face{font-family:D;src:url(${data("src/fonts/archivo-display.woff2", "font/woff2")})}@font-face{font-family:T;src:url(${data("src/fonts/archivo-text.woff2", "font/woff2")});font-weight:400 800}
*{margin:0}body{width:1200px;height:630px;overflow:hidden;position:relative;background:#050409;font-family:T;color:#fff}
img.h{position:absolute;left:392px;top:-252px;height:1622px}
.n{position:absolute;left:56px;top:50px;font:36px/1 D}
h1{position:absolute;left:54px;top:196px;font:400 100px/.96 D;letter-spacing:-.008em;white-space:nowrap}h1 b{font-weight:400;color:#bba6ff}
p{position:absolute;left:56px;bottom:52px;font-size:30px;font-weight:500;line-height:1.3;color:#d9d6e2}</style>
<img class=h src="${data("public/film/hero-b-1200.webp", "image/webp")}"><div class=n>bustedlab.com</div>
<h1>They built<br>the price.<br><b>We built<br>the scanner.</b></h1>`);
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
await p.screenshot({ path: path.join(root, "src/app/opengraph-image.jpg"), type: "jpeg", quality: 88 });
await b.close();
