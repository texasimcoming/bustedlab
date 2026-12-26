/**
 * The introduction film. How it is made: film/README.md.
 *
 * The files carry a version in their names because they are cached for a year
 * (next.config.ts). A new cut is a new version, never the same name again.
 *
 * These files are the picture only, 2.39:1, with no subtitles in it. The page
 * writes the subtitles itself, from the caption track, under the picture: the
 * ones drawn into the shareable copy would be eight pixels tall on a phone.
 */
export const FILM = {
  title: "The BustedLab introduction",
  seconds: 74,
  width: 1920,
  height: 804,
  large: "/film/intro-v1-1080.mp4",
  small: "/film/intro-v1-720.mp4",
  captions: "/film/intro-v1.en.vtt",
  cover: { base: "/film/intro-v1-cover", sizes: [640, 1080, 1920] },
} as const;

/** 74 becomes "1:14". */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
