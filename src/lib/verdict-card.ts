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
 * (card-facts.ts) and the link preview (ScanPreview.tsx).
 */
export interface Palette {
  /** The card, and the piece that came off. */
  field: string;
  /** Text on the field. */
  ink: string;
}

export const INK = "#0b0a10";

export const VERDICT_CONFIG: Record<"HIGH_MARKUP" | "OVERPRICED" | "FAIR" | "UNVERIFIED", Palette & { label: string }> = {
  HIGH_MARKUP: { label: "BUSTED", field: "#e5132b", ink: "#ffffff" },
  OVERPRICED: { label: "OVERPRICED", field: "#ffc414", ink: INK },
  FAIR: { label: "FAIR PRICE", field: "#12d596", ink: INK },
  UNVERIFIED: { label: "CLOSEST MATCH", field: "#bba6ff", ink: INK },
};

export const UNRESOLVED_CONFIG = { label: "NO MATCH", field: "#17151f", ink: "#f5f3ff" };
