import type { ScanRecord } from "@/lib/redis";
import { VERDICT_CONFIG } from "@/lib/verdict-card";
import { sourceLabel } from "@/lib/verdict-copy";

/**
 * The picture a shared scan shows in a chat, 1200 by 630, drawn by next/og.
 *
 * Most people who meet BustedLab meet this first, small, between two
 * messages. So it is the card's two ideas and nothing else: the colour is the
 * verdict, and the asking price is a bar, to scale, cut at the price the same
 * thing sells for (CutPhoto.tsx).
 */
type Shown = Pick<ScanRecord, "verdict" | "markup" | "savings" | "retailPrice" | "wholesalePrice" | "title" | "platform" | "priceTyped">;

const WIDE = 1072;
const TALL = 136;
const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function ScanPreview({ record }: { record: Shown }) {
  const { field, ink, label } = VERDICT_CONFIG[record.verdict];
  const fair = record.verdict === "FAIR";
  const kept = record.retailPrice > 0 ? Math.max(0.03, Math.min(1, record.wholesalePrice / record.retailPrice)) : 1;
  const real = Math.round(WIDE * kept);
  const loose = WIDE - real;
  const cut = loose > 6 && !fair;
  // The piece always drops by the same amount at its far end, however long it is.
  const tilt = Math.min(2.4, (Math.atan(16 / Math.max(loose, 1)) * 180) / Math.PI).toFixed(2);
  const title = record.title.length > 56 ? `${record.title.slice(0, 55).trimEnd()}…` : record.title;
  const seam = ink === "#ffffff" ? "rgba(255,255,255,0.24)" : "rgba(11,10,16,0.18)";

  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: field, color: ink, padding: "38px 64px 40px", fontFamily: "Archivo" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div style={{ fontFamily: "Archivo Display", fontSize: label.length > 7 ? 176 : 232, lineHeight: 0.86, marginLeft: -6, display: "flex" }}>{label}</div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", paddingBottom: label.length > 7 ? 6 : 20 }}>
          <div style={{ fontFamily: "Archivo Display", fontSize: 104, lineHeight: 0.92, display: "flex" }}>{`${record.markup.toLocaleString("en-US")}%`}</div>
          <div style={{ fontSize: 30, lineHeight: 1.2, display: "flex" }}>markup</div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 28, display: "flex" }}>{sourceLabel(record.platform)}</div>
            <div style={{ fontFamily: "Archivo Display", fontSize: 98, lineHeight: 0.98, display: "flex" }}>{usd(record.wholesalePrice)}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <div style={{ fontSize: 28, display: "flex" }}>{record.priceTyped ? "They ask (typed in)" : "They ask"}</div>
            <div style={{ fontFamily: "Archivo Display", fontSize: 98, lineHeight: 0.98, display: "flex" }}>{usd(record.retailPrice)}</div>
          </div>
        </div>
        <div style={{ display: "flex", position: "relative", width: WIDE, height: TALL }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: fair ? WIDE : real, height: TALL, borderRadius: cut ? "22px 0 0 22px" : "22px", background: "#0b0a10", display: "flex" }} />
          {cut && (
            <div style={{
              position: "absolute", left: real, top: 0, width: loose, height: TALL, display: "flex", alignItems: "center", justifyContent: "center",
              borderRadius: "0 22px 22px 0", background: seam, border: `3px solid ${ink}`, transformOrigin: "0% 100%",
              transform: record.verdict === "HIGH_MARKUP" ? `translate(18px, 0px) rotate(${tilt}deg)` : "translate(14px, 0px)",
              fontFamily: "Archivo Display", fontSize: 78,
            }}>
              {loose > 300 ? `+${usd(record.savings)}` : ""}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 28 }}>
        <div style={{ display: "flex" }}>{title}</div>
        <div style={{ fontFamily: "Archivo Display", fontSize: 40, display: "flex" }}>bustedlab.com</div>
      </div>
    </div>
  );
}
