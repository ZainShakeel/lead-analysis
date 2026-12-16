"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/Badge";

// 3-state push-queue control used on the Target Leads, Alternative Numbers,
// and Re-Engagement tables. Clicking "Push" only queues the row
// (pushRequestedAt) — it does not write to HubSpot. The actual HubSpot
// write-back and marking notePushed=true happens separately, done by a
// human/Claude-with-Chrome operator processing the queue.
export function PushStatus({
  notePushed,
  pushRequestedAt,
  pushEndpoint,
}: {
  notePushed: boolean;
  pushRequestedAt: Date | string | null;
  pushEndpoint: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  if (notePushed) {
    return <Badge tone="success">Yes</Badge>;
  }

  if (pushRequestedAt) {
    return <Badge tone="warning">Push Requested</Badge>;
  }

  async function handlePush() {
    setLoading(true);
    try {
      await fetch(pushEndpoint, { method: "PATCH" });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Badge tone="neutral">No</Badge>
      <button
        onClick={handlePush}
        disabled={loading}
        className="rounded-md bg-[#072929] text-white text-xs font-medium px-2.5 py-1 hover:bg-[#10292D] disabled:opacity-50 transition"
      >
        {loading ? "…" : "Push"}
      </button>
    </div>
  );
}
