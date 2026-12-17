"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Action bar shown above a derived-tab table once 1+ rows are selected.
// Selection itself is allowed on any row (pushed or not) so a filtered
// "Pushed" view can still be selected/exported — but only the still-pending
// rows among the selection are ever actually pushed. The push-bulk API also
// guards this server-side (`notePushed: false` in its where clause), so this
// is a belt-and-braces UI affordance, not the only safety net.
export function BulkPushBar({
  selectedIds,
  pushableIds,
  bulkPushEndpoint,
  onDone,
}: {
  selectedIds: string[];
  pushableIds: string[];
  bulkPushEndpoint: string;
  onDone: () => void;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  if (selectedIds.length === 0) return null;

  const pushableSet = new Set(pushableIds);
  const selectedPushable = selectedIds.filter((id) => pushableSet.has(id));
  const alreadyPushedCount = selectedIds.length - selectedPushable.length;

  async function handleBulkPush() {
    setLoading(true);
    try {
      await fetch(bulkPushEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedPushable }),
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
        {alreadyPushedCount > 0 && (
          <span className="text-[#072929]/60 font-normal">
            {" "}
            ({selectedPushable.length} pushable, {alreadyPushedCount} already pushed)
          </span>
        )}
      </span>
      {selectedPushable.length > 0 && (
        <button
          onClick={handleBulkPush}
          disabled={loading}
          className="rounded-md bg-[#072929] text-white text-xs font-medium px-3 py-1.5 hover:bg-[#10292D] disabled:opacity-50 transition"
        >
          {loading ? "Pushing…" : `Push Selected (${selectedPushable.length})`}
        </button>
      )}
    </div>
  );
}
