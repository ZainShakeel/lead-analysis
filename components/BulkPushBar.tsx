"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Action bar shown above a derived-tab table once 1+ rows are selected.
// "Push Selected" queues all selected rows in one request — still does not
// write to HubSpot, same as the per-row Push button.
export function BulkPushBar({
  selectedIds,
  bulkPushEndpoint,
  onDone,
}: {
  selectedIds: string[];
  bulkPushEndpoint: string;
  onDone: () => void;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  if (selectedIds.length === 0) return null;

  async function handleBulkPush() {
    setLoading(true);
    try {
      await fetch(bulkPushEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds }),
      });
      onDone();
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mb-3 flex items-center justify-between rounded-lg border border-[#B1FA63] bg-[#F6FDEC] px-4 py-2.5">
      <span className="text-sm font-medium text-[#072929]">
        {selectedIds.length} selected
      </span>
      <button
        onClick={handleBulkPush}
        disabled={loading}
        className="rounded-md bg-[#072929] text-white text-xs font-medium px-3 py-1.5 hover:bg-[#10292D] disabled:opacity-50 transition"
      >
        {loading ? "Pushing…" : `Push Selected (${selectedIds.length})`}
      </button>
    </div>
  );
}
