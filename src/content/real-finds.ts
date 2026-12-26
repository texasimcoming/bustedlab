/**
 * Real verdicts from our own test scans, mixed in among the activity
 * pop-ups (LiveToast.tsx). Every line here was returned by the live engine
 * for a real store's page; the run that holds it is named, so anyone can
 * look it up in evals/results. The store is never named.
 *
 * Add one only when the match was exact and both prices were read by the
 * engine. scripts/check-content.mjs refuses one that is not in its run.
 */
export interface RealFind { name: string; asked: number; found: number; run: number }

export const REAL_FINDS: RealFind[] = [
  { name: "Anti gravity humidifier", asked: 149.95, found: 48.88, run: 13 },
  { name: "Astronaut galaxy projector", asked: 59.99, found: 34, run: 15 },
  { name: "Neck and shoulder relaxer", asked: 50.49, found: 17.99, run: 13 },
];
