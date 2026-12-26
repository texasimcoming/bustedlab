import type { CSSProperties } from "react";
import type { VerdictData } from "@/components/VerdictCard";
import type { Palette } from "@/lib/verdict-card";
import { formatOriginalPrice, sourceLabel } from "@/lib/verdict-copy";

/**
 * THE CUT.
 *
 * The product photo stands for the asking price, to scale: its whole height is
 * what the shop asks, nothing at the bottom edge. A line runs across it at the
 * price the same thing sells for, and everything above the line comes loose
 * and lifts off the card.
 *
 * So the two prices decide the outline of the card, and no two are alike. A
 * large gap throws off most of the photo, a small one barely moves, a fair
 * price stays whole. It can be read across a room, with no word of English.
 *
 * What came loose takes the colour of the card, because the colour is the
 * verdict and that piece is what the verdict is about. What is left keeps the
 * product's own colours.
 *
 * Boxes, gradients and transforms only: the card is saved as an image by
 * html2canvas, which draws those and little else. The photo is a background
 * for the same reason (object-fit is not supported there).
 */
const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Marks at round amounts, few enough to read as a ruler: 1, 2 or 5 times a power of ten. */
function marks(top: number): number[] {
  if (!(top > 0)) return [];
  const rough = top / 12;
  const ten = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((n) => n * ten).find((n) => n >= rough) ?? 10 * ten;
  return Array.from({ length: Math.floor(top / step) }, (_, i) => (i + 1) * step).filter((v) => v < top * 0.985);
}

interface Props {
  data: VerdictData;
  palette: Palette;
  /** Undefined when there is no photo, or it failed to load. */
  photo?: string;
  height: number;
  radius: number;
  /** The line has run and the piece is off. */
  cut: boolean;
}

/** Height of the price tag that hangs from the line. */
const TAG = 60;

export default function CutPhoto({ data, palette, photo, height, radius, cut }: Props) {
  const finder = data.mode === "FINDER";
  const whole = finder || data.verdict === "FAIR";
  const kept = finder || !(data.retailPrice > 0) ? 1 : Math.max(0.03, Math.min(1, data.wholesalePrice / data.retailPrice));
  const real = Math.round(height * kept);
  const loose = height - real;
  const off = loose > 1 && !whole;
  // The asking price is written on the piece it belongs to, when it fits.
  const onPiece = off && loose >= 66;
  // A seller who asks in another currency is quoted in it; the figure under it
  // is in dollars, like every other figure on the card.
  // One nobody could read is marked, on the card itself: the card travels.
  const askLabel = `They ask${data.retailOriginal ? ` ${formatOriginalPrice(data.retailOriginal)}` : ""}${data.priceTyped ? " (typed in)" : ""}`;

  const layer = (from: "top" | "bottom"): CSSProperties => ({
    position: "absolute", left: 0, right: 0, [from]: 0, height: `${height}px`,
    backgroundColor: "#15131c",
    backgroundImage: photo ? `url("${photo}")` : "none",
    backgroundSize: "cover", backgroundPosition: "center",
    // No photo: the product's name fills the space, and is cut like one.
    overflow: "hidden", padding: "10px 18px", boxSizing: "border-box", wordBreak: "break-word",
    fontFamily: "var(--font-display), sans-serif", fontWeight: 900, fontSize: `${Math.round(height / 5.4)}px`, lineHeight: 0.94, color: "rgba(255,255,255,0.17)",
  });
  const name = photo ? null : Array(8).fill(data.productTitle).join(" ");
  const ruler = finder ? [] : marks(data.retailPrice).map((v, i) => ({ y: (v / data.retailPrice) * height, long: i % 5 === 4 }));
  const tick = (y: number, long: boolean, color: string) => (
    <div key={y} style={{ position: "absolute", right: 0, bottom: `${y}px`, width: long ? "18px" : "10px", height: "2px", background: color }} />
  );

  const small: CSSProperties = { fontSize: "12px", fontWeight: 600, lineHeight: "16px" };
  const large: CSSProperties = { fontSize: "33px", fontFamily: "var(--font-display), sans-serif", fontWeight: 900, lineHeight: "32px", letterSpacing: "-0.005em", whiteSpace: "nowrap" };

  return (
    <div style={{ position: "relative", height: `${height}px` }}>
      {/* What it sells for: the photo as it is. */}
      <div style={{
        position: "absolute", left: 0, right: 0, bottom: 0, height: `${off ? real : height}px`, overflow: "hidden",
        borderRadius: off ? 0 : `${radius}px ${radius}px 0 0`,
      }}>
        <div style={layer("bottom")} aria-hidden="true">{name}</div>
        {ruler.filter((t) => !off || t.y < real).map((t) => tick(t.y, t.long, "rgba(255,255,255,0.75)"))}
      </div>

      {/* What was added: the same photo in the colour of the verdict, loose. */}
      {off && (
        <div style={{
          position: "absolute", left: 0, right: 0, top: 0, height: `${loose}px`, transformOrigin: "0% 100%",
          transform: !cut ? "translate(0px, 0px)" : data.verdict === "HIGH_MARKUP" ? "translate(10px, -5px) rotate(-2.2deg)" : "translate(9px, -5px)",
          transition: "transform 0.55s cubic-bezier(0.25, 1.5, 0.45, 1) 0.3s",
        }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, overflow: "hidden", borderRadius: `${radius}px ${radius}px 0 0` }}>
            <div style={layer("top")} aria-hidden="true">{name}</div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, background: palette.wash, opacity: cut ? 1 : 0, transition: "opacity 0.25s ease 0.2s" }} />
            {ruler.filter((t) => t.y > real).map((t) => tick(t.y - real, t.long, palette.ink))}
          </div>
          {onPiece && <div style={{ position: "absolute", top: 0, right: 0, padding: "12px 28px 0 0", textAlign: "right", color: palette.ink, opacity: cut ? 1 : 0, transition: "opacity 0.2s ease 0.3s" }}>
            <div style={small}>{askLabel}</div>
            <div style={{ ...large, textDecoration: "line-through", textDecorationThickness: "2px" }}>{usd(data.retailPrice)}</div>
          </div>}
        </div>
      )}
      {!onPiece && !finder && (
        <div style={{ position: "absolute", top: "14px", right: "28px", padding: "7px 13px", borderRadius: "10px", background: "#0b0a10", color: "#ffffff", textAlign: "right" }}>
          <div style={small}>{askLabel}</div>
          <div style={large}>{usd(data.retailPrice)}</div>
        </div>
      )}

      {/* The line, past both edges of the card. */}
      {off && (
        <div style={{
          position: "absolute", left: "-10px", right: "-10px", bottom: `${real - 1}px`, height: "3px", background: "#ffffff",
          boxShadow: `0 0 12px 2px ${palette.field}`, transformOrigin: "0% 50%", transform: cut ? "scaleX(1)" : "scaleX(0)",
          transition: "transform 0.26s cubic-bezier(0.6, 0, 0.2, 1)",
        }} />
      )}

      {/* The price it sells for, hung from the line. */}
      <div style={{
        position: "absolute", left: "16px", bottom: `${whole ? 14 : Math.max(12, real - TAG - 11)}px`, height: `${TAG}px`, boxSizing: "border-box",
        padding: "7px 13px 0", borderRadius: "10px", background: "#0b0a10", color: "#ffffff",
        opacity: cut ? 1 : 0, transition: "opacity 0.2s ease 0.4s",
      }}>
        <div style={small}>{finder ? "Cheapest price found" : sourceLabel(data.platform)}</div>
        <div style={large}>{usd(data.wholesalePrice)}</div>
      </div>
    </div>
  );
}
