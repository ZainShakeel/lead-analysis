"use client";

import { useState, useRef } from "react";
import { PageHeader } from "@/components/PageHeader";
import { IconUpload } from "@/components/icons";

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [result, setResult] = useState<{
    rawRowCount: number;
    newLeadCount: number;
    skippedExisting: number;
    skippedUnmappedStatus: number;
    autoResearched: number;
    sentToLeadNurturing: number;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleUpload() {
    if (!file) return;
    setStatus("loading");
    setErrorMsg(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setResult(data);
      setStatus("done");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unknown error");
      setStatus("error");
    }
  }

  function pickFile(f: File | null) {
    setFile(f);
    setStatus("idle");
    setResult(null);
    setErrorMsg(null);
  }

  return (
    <div className="max-w-2xl mx-auto py-8 px-6 md:px-10">
      <PageHeader title="Daily HubSpot Export Upload" showUpload={false} />
      <p className="text-sm text-gray-500 -mt-4 mb-6">
        Upload today&apos;s HubSpot export (CSV or XLSX). Only leads with a Record
        ID not seen in any previous upload will be added — already-analyzed
        leads are left untouched.
      </p>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pickFile(e.dataTransfer.files?.[0] ?? null);
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition-colors ${
          dragging ? "border-[#B1FA63] bg-[#F6FDEC]" : "border-[#C1C1C1] bg-white hover:bg-[#F7F9F5]"
        }`}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EAFBD8] text-[#3C6B10]">
          <IconUpload width={22} height={22} />
        </div>
        <p className="text-sm font-medium text-[#072929]">
          {file ? file.name : "Drag & drop your export here, or click to browse"}
        </p>
        <p className="text-xs text-gray-400">CSV or XLSX</p>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          className="hidden"
          onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
        />
      </div>

      <button
        onClick={handleUpload}
        disabled={!file || status === "loading"}
        className="mt-5 w-full rounded-lg bg-[#B1FA63] text-[#072929] px-4 py-2.5 text-sm font-semibold shadow-sm hover:brightness-95 disabled:opacity-50 disabled:cursor-not-allowed transition"
      >
        {status === "loading" ? "Processing…" : "Upload & Analyze"}
      </button>

      {status === "done" && result && (
        <div className="mt-6 rounded-xl border border-[#D7EFC2] bg-[#F6FDEC] p-4 text-sm">
          <p className="font-semibold text-[#3C6B10]">Upload processed.</p>
          <ul className="mt-2 space-y-1 text-[#2f4a16]">
            <li>Rows in file: {result.rawRowCount}</li>
            <li>New leads added: {result.newLeadCount}</li>
            <li>Already seen (skipped): {result.skippedExisting}</li>
            <li>Unmapped status (skipped): {result.skippedUnmappedStatus}</li>
            <li>Alternate numbers auto-researched: {result.autoResearched}</li>
            <li>Sent to Lead Nurturing (no callable number): {result.sentToLeadNurturing}</li>
          </ul>
        </div>
      )}

      {status === "error" && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {errorMsg}
        </div>
      )}
    </div>
  );
}
