/**
 * A SCAN FOR A FRIEND. Somebody shares a card, a friend opens it and scans
 * something of their own, and whoever shared it gets that day's scan back.
 *
 * The friend has to be another browser on another address than the person who
 * shared, so opening a private window is not a friend, and counts once a month
 * for the same person. At most five come back in a day. Every scan handed back is
 * still a free scan under the same daily limits as any other (free-fund.ts),
 * so this moves who scans and never raises what scans can cost.
 *
 * What is kept is which counter to hand the scan back to, and a one-way hash
 * of the address, for thirty days. Nothing here ever stops a scan.
 */
import { getRedis, hashIdentifier, keys } from "@/lib/redis";

export const BACK_PER_DAY = 5;
const DAYS_KEPT = 30;
const ownerKey = (scanId: string) => `invite:of:${scanId}`;
const SCAN_ID = /^[a-z0-9]{8,48}$/;
const day = () => new Date().toISOString().slice(0, 10);

export async function rememberSharer(scanId: string, browserId: string | null, ip: string): Promise<void> {
  if (!browserId) return;
  await getRedis().set(ownerKey(scanId), JSON.stringify({ counter: keys.scanCount(`browser:${browserId}`), at: hashIdentifier(ip) }), { ex: DAYS_KEPT * 86400 });
}

/** True when a scan went back to the person who shared. */
export async function friendScanned(scanId: string | null, browserId: string | null, ip: string): Promise<boolean> {
  if (!scanId || !SCAN_ID.test(scanId)) return false;
  const redis = getRedis(), raw = await redis.get(ownerKey(scanId));
  const owner = (typeof raw === "string" ? JSON.parse(raw) : raw) as { counter?: string; at?: string } | null;
  const friend = hashIdentifier(ip);
  if (!owner?.counter || owner.at === friend || (browserId && owner.counter === keys.scanCount(`browser:${browserId}`))) return false;
  // One address is one friend, and five a day come back.
  if (!(await redis.set(`invite:friend:${owner.counter}:${friend}`, 1, { nx: true, ex: DAYS_KEPT * 86400 }))) return false;
  const given = `invite:back:${owner.counter}:${day()}`, n = await redis.incr(given);
  if (n === 1) await redis.expire(given, 2 * 86400);
  if (n > BACK_PER_DAY) return false;
  // Below nothing used is allowed: that is one more than the day's own scans.
  await redis.decr(owner.counter);
  const midnight = new Date();
  midnight.setUTCHours(24, 0, 0, 0);
  await redis.expireat(owner.counter, Math.floor(midnight.getTime() / 1000));
  return true;
}
