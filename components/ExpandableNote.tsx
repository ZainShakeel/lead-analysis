"use client";

import { useState } from "react";

export function ExpandableNote({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > 140;

  return (
    <div className="max-w-md">
      <p className={expanded ? "" : "line-clamp-2"}>{text}</p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1 text-xs font-medium text-[#5f9132] hover:text-[#072929]"
        >
          {expanded ? "Show less" : "View full note"}
        </button>
      )}
    </div>
  );
}
