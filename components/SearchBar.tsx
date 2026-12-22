"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { IconSearch } from "@/components/icons";

// Debounced text search box shared by every leads tab. Pushes/clears a `q`
// query param (name, email, or phone — matched server-side per tab) and
// always resets `page` back to 1 so a stale page number can't produce an
// empty result after the result set shrinks.
export function SearchBar({ placeholder = "Search by name, email, or phone…" }: { placeholder?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(searchParams.get("q") ?? "");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setValue(searchParams.get("q") ?? "");
  }, [searchParams]);

  function pushQuery(next: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (next) {
      params.set("q", next);
    } else {
      params.delete("q");
    }
    params.delete("page");
    const qs = params.toString();
    router.push(qs ? `?${qs}` : "?", { scroll: false });
  }

  function handleChange(next: string) {
    setValue(next);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => pushQuery(next), 350);
  }

  return (
    <div className="relative w-full max-w-xs">
      <IconSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" width={16} height={16} />
      <input
        type="text"
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-[#D8D8D8] bg-white py-2 pl-9 pr-8 text-sm text-[#072929] placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-[#5F9132]"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            setValue("");
            if (debounceRef.current) clearTimeout(debounceRef.current);
            pushQuery("");
          }}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
          aria-label="Clear search"
        >
          ✕
        </button>
      )}
    </div>
  );
}
