import crypto from "crypto";
import type { NextRequest } from "next/server";
import { isOperator } from "@/lib/operator";

/**
 * The way into the Studio. The operator token is typed once and exchanged for
 * a cookie that proves it was known, so the token itself is never kept in a
 * browser. The cookie is a signature over its own expiry date made with the
 * token: changing the token signs every device out.
 */
export const STUDIO_COOKIE = "bl_studio";
const DAYS = 30;
const sign = (until: string, secret: string) => crypto.createHmac("sha256", secret).update(`studio:${until}`).digest("hex");

/** The cookie's value, or null when what was typed is not the token. */
export function openStudio(typed: string): { value: string; maxAge: number } | null {
  const secret = process.env.ANALYTICS_TOKEN || "";
  const a = crypto.createHash("sha256").update(typed).digest(), b = crypto.createHash("sha256").update(secret).digest();
  if (!secret || !crypto.timingSafeEqual(a, b)) return null;
  const until = String(Date.now() + DAYS * 86_400_000);
  return { value: `${until}.${sign(until, secret)}`, maxAge: DAYS * 86_400 };
}

export function isStudioCookie(value: string | undefined): boolean {
  const secret = process.env.ANALYTICS_TOKEN || "";
  const [until, mark] = (value || "").split(".");
  if (!secret || !/^\d{13}$/.test(until || "") || !/^[0-9a-f]{64}$/.test(mark || "") || Number(until) < Date.now()) return false;
  return crypto.timingSafeEqual(Buffer.from(mark), Buffer.from(sign(until, secret)));
}

export const inStudio = (req: NextRequest): boolean => isOperator(req) || isStudioCookie(req.cookies.get(STUDIO_COOKIE)?.value);
