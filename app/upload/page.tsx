"use client";

import { useState } from "react";

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [result, setResult] = useState<{
    rawRowCount: number;
    newLeadCount: number;
    skippedExisting: number;
    skippedUnmappedStatus: number;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  return (
    <div className="max-w-xl mx-auto py-12 px-4">
      <h1 className="text-2xl font-semibold mb-2">Daily HubSpot Export Upload</h1>
      <p className="text-sm text-gray-500 mb-6">
        Upload today&apos;s HubSpot export (CSV or XLSX). Only leads with a Record
        ID not seen in any previous upload will be added — already-analyzed
        leads are left untouched.
      </p>

      <input
        type="file"
        accept=".csv,.xlsx,.xls"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        className="block w-full text-sm mb-4 file:mr-4 file:rounded-md file:border-0 file:bg-blue-600 file:text-white file:px-4 file:py-2"
      />

      <button
        onClick={handleUpload}
        disabled={!file || status === "loading"}
        className="rounded-md bg-blue-600 text-white px-4 py-2 text-sm font-medium disabled:opacity-50"
      >
        {status === "loading" ? "Processing..." : "Upload & Analyze"}
      </button>

      {status === "done" && result && (
        <div className="mt-6 rounded-md border border-green-200 bg-green-50 p-4 text-sm">
          <p className="font-medium text-green-800">Upload processed.</p>
          <ul className="mt-2 space-y-1 text-green-900">
            <li>Rows in file: {result.rawRowCount}</li>
            <li>New leads added: {result.newLeadCount}</li>
            <li>Already seen (skipped): {result.skippedExisting}</li>
            <li>Unmapped status (skipped): {result.skippedUnmappedStatus}</li>
          </ul>
        </div>
      )}

      {status === "error" && (
        <div className="mt-6 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {errorMsg}
        </div>
      )}
    </div>
  );
}
