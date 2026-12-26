// The picture a shared link shows: node film/og.mjs <folder with Geist-600.ttf, Geist-500.ttf>. Needs Playwright. Kept well under 300 KB for WhatsApp.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const pub = path.join(import.meta.dirname, "../public"), fonts = process.argv[2];
const data = (f, t) => `data:${t};base64,${fs.readFileSync(f).toString("base64")}`;
const face = w => `@font-face{font-family:G;font-weight:${w};src:url(${data(path.join(fonts, `Geist-${w}.ttf`), "font/ttf")})}`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(`<style>${face(600)}${face(500)}*{margin:0}body{width:1200px;height:630px;overflow:hidden;position:relative;background:radial-gradient(620px 560px at 960px 300px,rgba(110,82,217,.34),transparent),#050409;font-family:G;color:#f7f3ff}
img.h{position:absolute;right:-236px;top:-26px;height:790px}
.n{position:absolute;left:64px;top:56px;display:flex;align-items:center;gap:14px;font-size:30px;font-weight:600;letter-spacing:-.03em}.n img{height:44px;mix-blend-mode:screen}
h1{position:absolute;left:64px;top:220px;font-size:67px;font-weight:600;letter-spacing:-.05em;line-height:1.04}h1 b{font-weight:600;background:linear-gradient(90deg,#d6c9ff,#8a6ff0);-webkit-background-clip:text;color:transparent}
p{position:absolute;left:66px;top:386px;font-size:28px;font-weight:500;letter-spacing:-.015em;line-height:1.36;color:#b9b2cc}</style>
<img class=h src="${data(path.join(pub, "film/hero-b-1200.webp"), "image/webp")}"><div class=n><img src="${data(path.join(pub, "logo-120.webp"), "image/webp")}">BustedLab</div>
<h1>They built the price.<br><b>We built the scanner.</b></h1><p>The real price of anything you<br>see online. Before you pay.</p>`);
  await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(import.meta.dirname, "../src/app/opengraph-image.jpg"), type: "jpeg", quality: 90 });
  await b.close();
})();
