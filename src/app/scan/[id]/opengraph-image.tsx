import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { loadScanRecord } from "@/lib/scan-record";
import sharp from "sharp";
import ScanPreview, { keptOf, PHOTO_H, PHOTO_W } from "@/components/ScanPreview";
import { photoHalves } from "@/lib/card-preview";
import { sourceOfProxyPath } from "@/lib/image-proxy";
import { VERDICT_CONFIG } from "@/lib/verdict-card";

/**
 * The link preview for one scan.
 *
 * The site-wide opengraph-image is a generic marketing card, which is the
 * right thing for the homepage and the wrong thing for a share. Somebody who
 * posts a 2079% BUSTED and gets a preview reading "They built the price" has
 * had the single most persuasive artifact they will ever produce replaced with
 * a slogan. This renders THEIR verdict: the label, the markup, both prices and
 * the product cut at the honest price, at 1200x630 (ScanPreview.tsx).
 *
 * Generated once per scan and cached, so a card that goes viral renders here
 * once rather than once per impression.
 */
// Read through the same cache as the page (src/lib/scan-record.ts): a link
// preview is fetched by every platform the card is posted to, several times
// each, and none of those fetches should reach Redis.

// The site's own typeface (Archivo, SIL Open Font License, see assets/).
// Without it next/og draws every weight in its one built-in regular.
// Each path is spelled out so the build can see which files to ship.
const textFace = () => readFile(join(process.cwd(), "assets/Archivo-600.ttf"));
const displayFace = () => readFile(join(process.cwd(), "assets/Archivo-Display.ttf"));

export const alt = "BustedLab scan result";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

type Props = { params: Promise<{ id: string }> };

export default async function ScanOgImage({ params }: Props) {
  // Next 16: params reaches image generators as a Promise.
  const { id } = await params;
  const [record, text, display] = await Promise.all([loadScanRecord(id).catch(() => null), textFace(), displayFace()]);

  const look = record && VERDICT_CONFIG[record.verdict];
  const photo = record?.imageUrl && look ? await photoHalves(sourceOfProxyPath(record.imageUrl), PHOTO_W, PHOTO_H, keptOf(record), look.field, look.ink === "#ffffff") : null;

  const drawn = new ImageResponse(
    record ? <ScanPreview record={record} photo={photo} /> : (
      // A link whose scan is gone still says whose link it was.
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0b0a10", color: "#ffffff", padding: "52px 64px 48px", fontFamily: "Archivo" }}>
        <div style={{ display: "flex", flexDirection: "column", fontFamily: "Archivo Display", fontSize: 158, lineHeight: 0.92 }}>
          <div style={{ display: "flex" }}>They built the price.</div>
          <div style={{ display: "flex", color: "#bba6ff" }}>We built the scanner.</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 32 }}>
          <div style={{ display: "flex" }}>Scan any product</div>
          <div style={{ display: "flex", fontFamily: "Archivo Display", fontSize: 44 }}>bustedlab.com</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Archivo", data: text, weight: 400, style: "normal" },
        { name: "Archivo Display", data: display, weight: 400, style: "normal" },
      ],
    }
  );
  // A photo makes a PNG far heavier than the 300 KB some chats accept before
  // they show no picture at all, so it leaves here as a JPEG.
  const jpeg = await sharp(Buffer.from(await drawn.arrayBuffer())).flatten({ background: "#0b0a10" }).jpeg({ quality: 84, mozjpeg: true, chromaSubsampling: "4:4:4" }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    // A scan never changes, so the network keeps its picture for a day instead
    // of drawing it for every visitor. The stand-in is never kept: the scan may
    // only have been out of reach for a second. Nor is one whose photo was.
    headers: { "content-type": contentType, "cache-control": !record ? "no-store" : record.imageUrl && !photo ? "public, max-age=60, s-maxage=300" : "public, max-age=3600, s-maxage=86400" },
  });
}
