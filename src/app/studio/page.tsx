import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Brand } from "@/components/SiteNav";
import Studio, { StudioDoor } from "@/components/Studio";
import { STUDIO_COOKIE, isStudioCookie } from "@/lib/studio-access";

export const metadata: Metadata = { title: "Studio", robots: { index: false, follow: false } };

/** The owner's own page: today's posts, ready to send from a phone (src/app/api/studio/route.ts). */
export default async function StudioPage() {
  const inside = isStudioCookie((await cookies()).get(STUDIO_COOKIE)?.value);
  return (
    <main className="stu">
      <header className="stu-top"><Brand /></header>
      {inside ? <Studio /> : <StudioDoor />}
    </main>
  );
}
