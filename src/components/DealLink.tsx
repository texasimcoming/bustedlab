"use client";

import { track } from "@/lib/track";

/** The lower price on a shared scan's page, one tap away, counted when somebody opens it. */
export default function DealLink({ href, paid, price }: { href: string; paid: boolean; price: string }) {
  return (
    <div className="res-buy">
      <a href={href} target="_blank" rel={paid ? "noopener nofollow sponsored" : "noopener noreferrer nofollow"} className="btn-ghost res-go" onClick={() => track("deal_opened")}>
        {price}
      </a>
      {paid && <p className="pays">If you buy there, we may earn a commission. It never changes a verdict.</p>}
    </div>
  );
}
