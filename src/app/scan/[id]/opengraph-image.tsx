import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { unstable_cache } from "next/cache";
import { getScanRecord } from "@/lib/redis";
import ScanPreview from "@/components/ScanPreview";

/**
 * The link preview for one scan.
 *
 * The site-wide opengraph-image is a generic marketing card, which is the
 * right thing for the homepage and the wrong thing for a share. Somebody who
 * posts a 2079% BUSTED and gets a preview reading "They built the price" has
 * had the single most persuasive artifact they will ever produce replaced with
 * a slogan. This renders THEIR verdict: the label, the markup, both prices and
 * the price cut to scale, at 1200x630 (ScanPreview.tsx).
 *
 * Generated once per scan and cached, so a card that goes viral renders here
 * once rather than once per impression.
 */
// Same read-through cache as the page. A link preview is fetched by every
// platform the card is posted to, several times each, and none of those
// fetches should reach Redis.
const cachedRecord = unstable_cache(
  async (id: string) => getScanRecord(id),
  ["scan-record-og"],
  { revalidate: 3600 }
);

// The site's own typeface (Archivo, SIL Open Font License, see assets/).
// Without it next/og draws every weight in its one built-in regular.
// Each path is spelled out so the build can see which files to ship.
const textFace = () => readFile(join(process.cwd(), "assets/Archivo-600.ttf"));
const displayFace = () => readFile(join(process.cwd(), "assets/Archivo-Display.ttf"));

export const alt = "BustedLab scan result";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Props = { params: Promise<{ id: string }> };

export default async function ScanOgImage({ params }: Props) {
  // Next 16: params reaches image generators as a Promise.
  const { id } = await params;
  const [record, text, display] = await Promise.all([cachedRecord(id), textFace(), displayFace()]);

  return new ImageResponse(
    record ? <ScanPreview record={record} /> : (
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
}
