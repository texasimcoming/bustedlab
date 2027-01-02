import { NextRequest, NextResponse } from "next/server";
import { countInWindow } from "@/lib/redis";
import { STUDIO_COOKIE, openStudio } from "@/lib/studio-access";

export const dynamic = "force-dynamic";

/** Ten tries an hour from one address, and none at all while they cannot be counted. */
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const tries = await countInWindow("studio", ip, 3600).catch(() => Infinity);
  if (tries > 10) return NextResponse.json({ error: "Too many tries. Wait an hour." }, { status: 429 });
  const body = (await req.json().catch(() => null)) as { token?: unknown } | null;
  const pass = typeof body?.token === "string" ? openStudio(body.token.trim()) : null;
  if (!pass) return NextResponse.json({ error: "That is not the operator token." }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(STUDIO_COOKIE, pass.value, { maxAge: pass.maxAge, httpOnly: true, sameSite: "strict", secure: true, path: "/" });
  return res;
}
