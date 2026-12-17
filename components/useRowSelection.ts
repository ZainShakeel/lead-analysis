"use client";

import { useState, useMemo } from "react";

// Shared selection state for bulk-select tables. `selectableIds` is the full
// set of ids the checkbox/select-all UI operates on — selection is allowed
// regardless of push status (e.g. so a "Pushed" filtered view can still be
// selected and exported). Which of those selected rows can actually be
// pushed is a separate concern handled by the caller (see BulkPushBar).
export function useRowSelection(selectableIds: string[]) {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const allSelected = selectableIds.length > 0 && selectableIds.every((id) => selected.has(id));
  const someSelected = selectableIds.some((id) => selected.has(id));

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(selectableIds));
  }

  function clear() {
    setSelected(new Set());
  }

  const selectedIds = useMemo(() => Array.from(selected), [selected]);

  return { selected, selectedIds, allSelected, someSelected, toggleOne, toggleAll, clear };
}
