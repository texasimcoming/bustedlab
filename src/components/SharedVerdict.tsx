"use client";

import VerdictCard, { type VerdictData } from "@/components/VerdictCard";

/**
 * The card on a shared scan page.
 *
 * The whole arrival runs: someone coming from a shared link is seeing this for
 * the first time and gets the same reading, cut and landing the scanner gives.
 * The tone does NOT play: there has been no tap on this page, so sound would
 * be both hostile and blocked.
 */
export default function SharedVerdict({ data }: { data: VerdictData }) {
  return <VerdictCard data={data} animate note />;
}
