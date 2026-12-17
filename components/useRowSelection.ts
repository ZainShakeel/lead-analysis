"use client";

import { useState, useMemo } from "react";

// Shared selection state for bulk-select tables. `selectableIds` is the set
// of ids allowed to be checked (rows already pushed/requested are excluded
// by the caller before passing them in).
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
