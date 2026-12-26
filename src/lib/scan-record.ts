import { unstable_cache } from "next/cache";
import { readScanRecord, type ScanRecord } from "@/lib/redis";

/**
 * One shared scan, for its page and for the picture a shared link shows.
 *
 * A record never changes once written, so a found one is kept for an hour and
 * a post that travels costs one database read, not one per visitor. Only a
 * found record is kept. "Not there" and "the database did not answer" are both
 * thrown inside the cache, because it stores what is returned and never what
 * is thrown: storing either would tell everyone who followed a shared link
 * that the scan does not exist, for the next hour, over one bad second.
 */
const MISSING = "scan-record-missing";

const cached = unstable_cache(
  async (id: string): Promise<ScanRecord> => {
    const record = await readScanRecord(id);
    if (!record) throw new Error(MISSING);
    return record;
  },
  ["scan-record-v2"],
  { revalidate: 3600, tags: ["scan-record"] }
);

/** The record, or null when there is none. Throws when the database cannot be read, which is not the same thing. */
export async function loadScanRecord(id: string): Promise<ScanRecord | null> {
  for (let tries = 0; ; tries++) {
    try {
      return await cached(id);
    } catch (e) {
      if (e instanceof Error && e.message === MISSING) return null;
      if (tries >= 1) throw e;
      await new Promise((done) => setTimeout(done, 250));
    }
  }
}
