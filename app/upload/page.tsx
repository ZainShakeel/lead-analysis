"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/PageHeader";
import { IconUpload } from "@/components/icons";

interface AnalysisJob {
  id: string;
  category: string;
  status: "Queued" | "Running" | "Done";
  leadCount: number;
  targetLeadsCount: number | null;
  alternativeNumbersCount: number | null;
  reEngagementCount: number | null;
  leadNurturingCount: number | null;
  convertedByCFCount: number | null;
  remainingValidCount: number | null;
}

const CATEGORY_LABELS: Record<string, string> = {
  NI: "Not Interested (NI)",
  NQL: "Not Qualified Lead (NQL)",
  Unresponsive: "Unresponsive",
  SentToQA: "Sent to QA",
  QAOnHold: "QA On Hold",
  Unapproved: "Unapproved",
};

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [result, setResult] = useState<{
    uploadSnapshotId: string;
    rawRowCount: number;
    newLeadCount: number;
    skippedExisting: number;
    skippedUnmappedStatus: number;
    autoResearched: number;
    sentToLeadNurturing: number;
    categoryBreakdown: Record<string, number>;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [jobs, setJobs] = useState<Record<string, AnalysisJob>>({});
  const [queuing, setQueuing] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const refreshJobs = useCallback(async (uploadSnapshotId: string) => {
    const res = await fetch(`/api/analysis-jobs?uploadSnapshotId=${uploadSnapshotId}`);
    const data = await res.json();
    const byCategory: Record<string, AnalysisJob> = {};
    for (const job of data.jobs ?? []) byCategory[job.category] = job;
    setJobs(byCategory);
  }, []);

  // Poll while any job is still Queued/Running, so a result filled in from
  // the Claude Code session shows up here without a manual page refresh.
  useEffect(() => {
    if (!result) return;
    const hasActive = Object.values(jobs).some((j) => j.status !== "Done");
    if (!hasActive && Object.keys(jobs).length > 0) return;
    const interval = setInterval(() => refreshJobs(result.uploadSnapshotId), 5000);
    return () => clearInterval(interval);
  }, [result, jobs, refreshJobs]);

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
      await refreshJobs(data.uploadSnapshotId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unknown error");
      setStatus("error");
    }
  }

  async function handleAnalyze(category: string) {
    if (!result) return;
    setQueuing(category);
    try {
      const res = await fetch("/api/analysis-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uploadSnapshotId: result.uploadSnapshotId, category }),
      });
      const job = await res.json();
      setJobs((prev) => ({ ...prev, [category]: job }));
    } finally {
      setQueuing(null);
    }
  }

  function pickFile(f: File | null) {
    setFile(f);
    setStatus("idle");
    setResult(null);
    setErrorMsg(null);
    setJobs({});
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-6 md:px-10">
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
        {status === "loading" ? "Processing…" : "Upload"}
      </button>

      {status === "done" && result && (
        <>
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

          <div className="mt-6 rounded-xl border border-[#E4E4E4] bg-white overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E4E4E4]">
              <p className="font-semibold text-[#072929] text-sm">New leads by category</p>
              <p className="text-xs text-gray-400 mt-0.5">
                Click Analyze to queue a category for deep review — call-transcript/note
                review, Target Leads / Alternative Number / Re-Engagement routing. A
                human operator runs the queued review; this page updates automatically
                once it&apos;s done.
              </p>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-400 border-b border-[#E4E4E4]">
                  <th className="px-4 py-2 font-medium">Category</th>
                  <th className="px-4 py-2 font-medium">New leads</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">Result</th>
                  <th className="px-4 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(result.categoryBreakdown).map(([category, count]) => {
                  const job = jobs[category];
                  return (
                    <tr key={category} className="border-b border-[#F0F0F0] last:border-0">
                      <td className="px-4 py-3 font-medium text-[#072929]">
                        {CATEGORY_LABELS[category] ?? category}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{count}</td>
                      <td className="px-4 py-3">
                        {!job && <span className="text-gray-400">Not queued</span>}
                        {job?.status === "Queued" && (
                          <span className="inline-flex items-center gap-1.5 text-amber-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                            Queued
                          </span>
                        )}
                        {job?.status === "Running" && (
                          <span className="inline-flex items-center gap-1.5 text-blue-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
                            Analyzing…
                          </span>
                        )}
                        {job?.status === "Done" && (
                          <span className="inline-flex items-center gap-1.5 text-[#3C6B10]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#5EA61B]" />
                            Done
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-600 text-xs">
                        {job?.status === "Done" ? (
                          <div className="space-y-0.5">
                            {!!job.targetLeadsCount && <div>Target Leads: {job.targetLeadsCount}</div>}
                            {!!job.alternativeNumbersCount && <div>Alt. Numbers: {job.alternativeNumbersCount}</div>}
                            {!!job.reEngagementCount && <div>Re-Engagement: {job.reEngagementCount}</div>}
                            {!!job.leadNurturingCount && <div>Lead Nurturing: {job.leadNurturingCount}</div>}
                            {!!job.convertedByCFCount && <div>Converted by CF: {job.convertedByCFCount}</div>}
                            {job.remainingValidCount != null && (
                              <div>Stayed valid in {category}: {job.remainingValidCount}</div>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {!job && (
                          <button
                            onClick={() => handleAnalyze(category)}
                            disabled={queuing === category}
                            className="rounded-md bg-[#072929] text-white text-xs font-medium px-3 py-1.5 hover:brightness-110 disabled:opacity-50 transition"
                          >
                            {queuing === category ? "Queuing…" : "Analyze"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {status === "error" && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {errorMsg}
        </div>
      )}
    </div>
  );
}
