"use client";

import { track } from "@/lib/track";

/** The cheaper listing on a shared scan's page, counted when somebody opens it. */
export default function DealLink({ href, paid }: { href: string; paid: boolean }) {
  return (
    <>
      <a href={href} target="_blank" rel={paid ? "noopener nofollow sponsored" : "noopener noreferrer nofollow"} className="deal-link" onClick={() => track("deal_opened")}>
        See the cheaper listing
      </a>
      {paid && <p className="pays">If you buy there, we may earn a commission. It never changes a verdict.</p>}
    </>
  );
}
