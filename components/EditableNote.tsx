"use client";

import { useState } from "react";

// Plain inline textarea editor for a note/remark field. Editing is
// independent from the push-queue — saving here never touches
// notePushed/pushRequestedAt.
export function EditableNote({
  value,
  endpoint,
  field,
}: {
  value: string;
  endpoint: string;
  field: string;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(value);
  const [saving, setSaving] = useState(false);

  if (!editing) {
    return (
      <div className="flex items-start gap-2">
        <span className="max-w-xs truncate text-gray-600">{text}</span>
        <button
          onClick={() => setEditing(true)}
          className="shrink-0 text-xs font-medium text-[#072929]/60 hover:text-[#072929] underline underline-offset-2"
        >
          Edit
        </button>
      </div>
    );
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: text }),
      });
      if (res.ok) setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-1.5 min-w-[220px]">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        className="w-full rounded-md border border-[#E0E0E0] bg-white px-2 py-1.5 text-xs text-[#072929] focus:outline-none focus:ring-2 focus:ring-[#B1FA63]"
      />
      <div className="flex gap-2">
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-md bg-[#072929] text-white text-xs font-medium px-2.5 py-1 hover:bg-[#10292D] disabled:opacity-50 transition"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        <button
          onClick={() => {
            setText(value);
            setEditing(false);
          }}
          disabled={saving}
          className="rounded-md border border-[#E0E0E0] text-[#072929] text-xs font-medium px-2.5 py-1 hover:bg-[#F4F2F0] transition"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
