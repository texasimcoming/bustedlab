import type { PhotoHalves } from "@/lib/card-preview";
import type { ScanRecord } from "@/lib/redis";
import { VERDICT_CONFIG } from "@/lib/verdict-card";
import { sourceLabel } from "@/lib/verdict-copy";

/**
 * The picture a shared scan shows in a chat, 1200 by 630, drawn by next/og.
 *
 * Most people who meet BustedLab meet this first, small, between two messages.
 * So it is the card laid on its side: the product, cut at the honest price
 * with the added part engraved, then the verdict and the two prices. The price
 * somebody is asked is never larger than the one the thing sells for.
 */
type Shown = Pick<ScanRecord, "verdict" | "markup" | "savings" | "retailPrice" | "wholesalePrice" | "title" | "platform" | "priceTyped">;

export const PHOTO_W = 500;
export const PHOTO_H = 630;
const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
/** The letters in the display cut are about this wide for their size. */
const fit = (s: string, room: number, most: number) => Math.min(most, Math.floor(room / (s.length * 0.452)));
/** The four words, measured in the same cut: their width at a size of one. */
const WORD: Record<string, number> = { BUSTED: 2.916, OVERPRICED: 4.751, "FAIR PRICE": 4.055, "CLOSEST MATCH": 6.139 };

export const keptOf = (record: Pick<ScanRecord, "verdict" | "retailPrice" | "wholesalePrice">) =>
  record.verdict === "FAIR" || !(record.retailPrice > 0) ? 1 : Math.max(0.03, Math.min(1, record.wholesalePrice / record.retailPrice));

export default function ScanPreview({ record, photo }: { record: Shown; photo: PhotoHalves | null }) {
  const { field, ink, label } = VERDICT_CONFIG[record.verdict];
  const fair = record.verdict === "FAIR", busted = record.verdict === "HIGH_MARKUP";
  const left = photo ? PHOTO_W + 50 : 72, room = 1200 - left - 60;
  const title = record.title.length > (photo ? 26 : 60) ? `${record.title.slice(0, photo ? 25 : 59).trimEnd()}…` : record.title;
  const pair = [`${record.markup.toLocaleString("en-US")}% markup`, fair ? `${usd(record.savings)} apart` : `Save ${usd(record.savings)}`];
  const facts = fit(pair.join("   "), room, 74);
  const found = fit(usd(record.wholesalePrice), room * 0.54, 142), asked = Math.min(fit(usd(record.retailPrice), room * 0.42, 96), found);

  return (
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: field, color: ink, fontFamily: "Archivo" }}>
      {photo && (
        <div style={{ position: "absolute", left: 0, top: 0, width: PHOTO_W, height: PHOTO_H, display: "flex", background: "#0b0a10", overflow: "hidden" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.bottom} alt="" width={PHOTO_W} height={PHOTO_H - photo.cut} style={{ position: "absolute", left: 0, top: photo.cut }} />
          {photo.top && (
            <div style={{ position: "absolute", left: 0, top: 0, width: PHOTO_W, height: PHOTO_H, display: "flex" }}>
              {/* The cut is dark and deep, with the light still in its edge. */}
              <div style={{ position: "absolute", left: 0, top: photo.cut - 24, width: PHOTO_W, height: 24, background: "#0b0a10", display: "flex" }} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.top} alt="" width={PHOTO_W + 24} height={photo.cut} style={{ position: "absolute", left: -12, top: -12, transformOrigin: "0% 100%", transform: busted ? "rotate(-1.7deg)" : "rotate(0deg)" }} />
              <div style={{ position: "absolute", left: 0, top: photo.cut - 3, width: PHOTO_W, height: 6, background: "#ffffff", display: "flex" }} />
            </div>
          )}
        </div>
      )}
      <div style={{ position: "absolute", left, top: 46, width: room, height: 540, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontFamily: "Archivo Display", fontSize: Math.min(250, Math.floor(room / WORD[label])), lineHeight: 0.84, marginLeft: -5, display: "flex", whiteSpace: "nowrap" }}>{label}</div>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "Archivo Display", fontSize: facts, lineHeight: 1, marginTop: 20, whiteSpace: "nowrap" }}>
            <div style={{ display: "flex" }}>{pair[0]}</div>
            <div style={{ display: "flex" }}>{pair[1]}</div>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 30, display: "flex" }}>{sourceLabel(record.platform)}</div>
            <div style={{ fontFamily: "Archivo Display", fontSize: found, lineHeight: 0.96, display: "flex" }}>{usd(record.wholesalePrice)}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <div style={{ fontSize: 30, display: "flex" }}>{record.priceTyped ? "They ask (typed in)" : "They ask"}</div>
            <div style={{ fontFamily: "Archivo Display", fontSize: asked, lineHeight: 1.06, display: "flex", position: "relative" }}>
              {usd(record.retailPrice)}
              {!fair && <div style={{ position: "absolute", left: -8, right: -8, top: asked * 0.52, height: 7, background: ink, display: "flex" }} />}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 27 }}>
          <div style={{ display: "flex", whiteSpace: "nowrap" }}>{title}</div>
          <div style={{ fontFamily: "Archivo Display", fontSize: 44, display: "flex" }}>bustedlab.com</div>
        </div>
      </div>
    </div>
  );
}
