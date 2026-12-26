/**
 * THE RED CARD.
 *
 * The colour is the verdict. Most of the world already knows what a red card
 * and a yellow card mean, so the result is understood before a word is read:
 * red for busted, yellow for overpriced, green for fair. A closest match is not
 * a verdict, so it wears the brand's violet and never one of those three.
 *
 * Flat colour, not a dark panel with a glow: it stands out in a feed of dark
 * panels, it survives a small thumbnail and it prints.
 *
 * Every pair of text and field here is at least 4.5 to 1. Shared by the card
 * (VerdictCard.tsx), its cut photo and the link preview (ScanPreview.tsx).
 */
export interface Palette {
  /** The card, and the piece that came off. */
  field: string;
  /** Text on the field. */
  ink: string;
  /** The field again, see-through enough to show the photo under it. */
  wash: string;
}

export const INK = "#0b0a10";

/** `size` sets the verdict across the full width of the card, whatever that is. */
export const VERDICT_CONFIG: Record<"HIGH_MARKUP" | "OVERPRICED" | "FAIR" | "UNVERIFIED", Palette & { label: string; size: string }> = {
  HIGH_MARKUP: { label: "BUSTED", size: "31.4cqw", field: "#e5132b", ink: "#ffffff", wash: "rgba(229,19,43,0.8)" },
  OVERPRICED: { label: "OVERPRICED", size: "19.3cqw", field: "#ffc414", ink: INK, wash: "rgba(255,196,20,0.8)" },
  FAIR: { label: "FAIR PRICE", size: "22.2cqw", field: "#12d596", ink: INK, wash: "rgba(18,213,150,0.8)" },
  UNVERIFIED: { label: "CLOSEST MATCH", size: "14.4cqw", field: "#bba6ff", ink: INK, wash: "rgba(187,166,255,0.8)" },
};

export const UNRESOLVED_CONFIG = { label: "NO MATCH", size: "22.8cqw", field: "#17151f", ink: "#f5f3ff", wash: "rgba(23,21,31,0.8)" };
