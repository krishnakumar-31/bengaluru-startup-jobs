"use client";

import React, { useState, useRef, useMemo } from "react";
import {
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Database,
  RefreshCw,
  ShieldCheck,
  Download,
  FileSpreadsheet,
  Building2,
  MapPin,
  Briefcase,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import {
  adminPreviewImport,
  adminConfirmImport,
  adminDownloadImportTemplate,
} from "@/lib/admin-api";
import { ImportPreviewResponse, ImportConfirmResponse } from "@/types/api";

const SCHEMA_SECTIONS = {
  company: {
    label: "Company Identity",
    cols: [
      { name: "company_name", req: true, note: "Canonical startup name (matched if existing)" },
      { name: "company_slug", req: false, note: "URL slug auto-generated if omitted" },
      { name: "industry", req: false, note: "FinTech, AI / ML, Enterprise SaaS, etc." },
      { name: "website", req: false, note: "Official HTTPS domain" },
      { name: "cin", req: false, note: "MCA Corporate Identification Number" },
      { name: "founded_year / company_size", req: false, note: "Incorporation year & team band" },
    ],
  },
  office: {
    label: "Bengaluru Premises",
    cols: [
      { name: "locality", req: true, note: "Tech corridor (Koramangala, HSR, Indiranagar, etc.)" },
      { name: "latitude", req: true, note: "Greater Bengaluru bounds: 12.70 to 13.25" },
      { name: "longitude", req: true, note: "Greater Bengaluru bounds: 77.35 to 77.85" },
      { name: "address / postal_code", req: false, note: "Building, tech park & 560xxx PIN" },
      { name: "office_name / is_headquarters", req: false, note: "Facility label & boolean HQ flag" },
    ],
  },
  job: {
    label: "Vacancy Spec",
    cols: [
      { name: "job_title", req: false, note: "Omit for Company/Office-only rows" },
      { name: "employment_type / work_mode", req: false, note: "full_time, contract / in-office, hybrid" },
      { name: "salary_min / salary_max / currency", req: false, note: "Annual numeric compensation band" },
      { name: "vacancies / skills", req: false, note: "Headcount integer & comma-separated stack" },
      { name: "application_url / job_source_url", req: false, note: "Direct career URL & audit proof" },
    ],
  },
};

export default function AdminImportsPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState<ImportPreviewResponse | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [confirmDrawerOpen, setConfirmDrawerOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmResult, setConfirmResult] = useState<ImportConfirmResponse | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const [schemaTab, setSchemaTab] = useState<"company" | "office" | "job">("company");
  const [rowFilter, setRowFilter] = useState<"all" | "valid" | "issues">("all");
  const [expandedRows, setExpandedRows] = useState<Record<number, boolean>>({});

  const activeStage = confirmResult ? 3 : previewData ? 2 : 1;

  const handleDownloadTemplate = () => {
    adminDownloadImportTemplate();
  };

  const selectFile = (f: File) => {
    setFile(f);
    setPreviewData(null);
    setPreviewError(null);
    setConfirmResult(null);
    setConfirmError(null);
    setConfirmDrawerOpen(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      selectFile(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      selectFile(e.dataTransfer.files[0]);
    }
  };

  const runPreview = async () => {
    if (!file) return;
    try {
      setPreviewLoading(true);
      setPreviewError(null);
      setConfirmResult(null);
      const res = await adminPreviewImport(file);
      setPreviewData(res);
      setRowFilter("all");
    } catch (err: unknown) {
      setPreviewError(err instanceof Error ? err.message : "Failed to parse and preview import file");
    } finally {
      setPreviewLoading(false);
    }
  };

  const runConfirm = async () => {
    if (!previewData?.raw_accepted_json) return;
    try {
      setConfirming(true);
      setConfirmError(null);
      const res = await adminConfirmImport(previewData.raw_accepted_json);
      setConfirmResult(res);
      setConfirmDrawerOpen(false);
    } catch (err: unknown) {
      setConfirmError(err instanceof Error ? err.message : "Failed to ingest accepted records");
    } finally {
      setConfirming(false);
    }
  };

  const sanitizeCsvValue = (val: string): string => {
    if (!val) return '""';
    let clean = String(val);
    if (/^[=+\-@]/.test(clean)) {
      clean = `'${clean}`;
    }
    return `"${clean.replace(/"/g, '""')}"`;
  };

  const downloadInvalidRowsReport = () => {
    if (!previewData) return;
    const invalidItems = previewData.items.filter((item) => !item.valid);
    if (invalidItems.length === 0) return;

    const headers = ["Row Number", "Company Name", "Locality", "Job Title", "Validation Issues"];
    const rows = invalidItems.map((item) => [
      sanitizeCsvValue(String(item.row_number ?? "")),
      sanitizeCsvValue(item.company_name || ""),
      sanitizeCsvValue(item.locality || ""),
      sanitizeCsvValue(item.job_title || ""),
      sanitizeCsvValue(item.issues.join("; ")),
    ]);

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `import_invalid_rows_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const resetAll = () => {
    setFile(null);
    setPreviewData(null);
    setPreviewError(null);
    setConfirmResult(null);
    setConfirmError(null);
    setConfirmDrawerOpen(false);
    setExpandedRows({});
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const filteredPreviewItems = useMemo(() => {
    if (!previewData) return [];
    if (rowFilter === "valid") return previewData.items.filter((i) => i.valid);
    if (rowFilter === "issues") return previewData.items.filter((i) => !i.valid);
    return previewData.items;
  }, [previewData, rowFilter]);

  const validPct = previewData?.total_records
    ? Math.round((previewData.accepted_count / previewData.total_records) * 100)
    : 0;

  return (
    <div className="space-y-6 pb-16">
      {/* 1. Editorial Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#e2e8f0] pb-6">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-[#5a6a85] mb-1.5">
            <span className="text-[#2832b1] font-bold">05 // DATA OPERATIONS</span>
            <span className="text-slate-300">·</span>
            <span>35-COLUMN UNIFIED SCHEMA</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#0b132b]">
            Bulk Data Ingestion Pipeline
          </h1>
          <p className="text-xs sm:text-sm text-[#5a6a85] mt-1 max-w-2xl leading-relaxed">
            Stage, strictly validate, and atomically commit Bengaluru startups, physical premises, and active vacancies from CSV or JSON.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="px-5 py-2.5 bg-[#0b132b] hover:bg-[#2832b1] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer self-start lg:self-auto"
        >
          <Download className="w-4 h-4 text-[#e17942]" />
          <span>Download 35-Col CSV Template</span>
        </button>
      </section>

      {/* 2. Horizontal 3-Stage Pipeline Track */}
      <section className="bg-white border border-[#e2e8f0] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#e2e8f0]">
        {[
          { step: 1, code: "01", title: "Stage Dataset", sub: "UTF-8 / UTF-8 BOM CSV or JSON" },
          { step: 2, code: "02", title: "Schema Validation", sub: "Row-by-row dry run & diffing" },
          { step: 3, code: "03", title: "Atomic Commit", sub: "PostgreSQL transaction execution" },
        ].map((s) => {
          const isCurrent = activeStage === s.step;
          const isDone = activeStage > s.step;
          return (
            <div
              key={s.step}
              className={`px-5 py-3.5 flex items-center justify-between transition-colors ${
                isCurrent ? "bg-[#eef1ff]/60 border-b-2 border-b-[#2832b1]" : isDone ? "bg-emerald-50/40" : ""
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`font-mono text-xs font-black px-2 py-1 ${
                    isCurrent
                      ? "bg-[#2832b1] text-white"
                      : isDone
                      ? "bg-emerald-600 text-white"
                      : "bg-[#f8f9fd] text-[#5a6a85] border border-[#e2e8f0]"
                  }`}
                >
                  {s.code}
                </span>
                <div>
                  <div className="text-xs font-extrabold text-[#0b132b]">{s.title}</div>
                  <div className="text-[11px] text-[#5a6a85]">{s.sub}</div>
                </div>
              </div>
              {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            </div>
          );
        })}
      </section>

      {/* 3. Stage 3 Output: Execution Ledger */}
      {confirmResult && (
        <section className="bg-white border border-emerald-300 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e8ecf4]">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-lg font-black text-[#0b132b]">Database Ingestion Committed</h2>
                <p className="text-xs text-emerald-700 mt-0.5">{confirmResult.message}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={resetAll}
              className="px-4 py-2 bg-[#2832b1] hover:bg-[#1b2282] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Stage New Dataset</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#e2e8f0] border border-[#e2e8f0]">
            <div className="p-4">
              <span className="font-mono text-[10px] uppercase text-[#5a6a85] block">Companies</span>
              <div className="text-3xl font-black text-emerald-700 font-mono mt-1">
                +{confirmResult.companies_created}{" "}
                <span className="text-sm text-[#5a6a85] font-normal">/ ~{confirmResult.companies_updated} reused</span>
              </div>
            </div>
            <div className="p-4">
              <span className="font-mono text-[10px] uppercase text-[#5a6a85] block">Offices</span>
              <div className="text-3xl font-black text-[#2832b1] font-mono mt-1">
                +{confirmResult.offices_created}{" "}
                <span className="text-sm text-[#5a6a85] font-normal">/ ~{confirmResult.offices_updated} reused</span>
              </div>
            </div>
            <div className="p-4">
              <span className="font-mono text-[10px] uppercase text-[#5a6a85] block">Vacancies</span>
              <div className="text-3xl font-black text-[#e17942] font-mono mt-1">
                +{confirmResult.jobs_created}{" "}
                <span className="text-sm text-[#5a6a85] font-normal">/ ~{confirmResult.jobs_updated} updated</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 4. Split Dropzone Workspace + Live 35-Column Schema Inspector */}
      {!confirmResult && (
        <section className="bg-white border border-[#e2e8f0] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#e2e8f0]">
          {/* Left (7 Cols): Tactile Staging Pad */}
          <div className="lg:col-span-7 p-6 flex flex-col justify-between space-y-5">
            <div
              onDrop={handleDrop}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed p-10 flex flex-col items-center justify-center text-center cursor-pointer transition-all min-h-[250px] ${
                isDragging
                  ? "border-[#2832b1] bg-[#eef1ff]/70 scale-[0.995]"
                  : file
                  ? "border-[#2832b1]/50 bg-[#f8f9fd]"
                  : "border-[#cbd5e1] hover:border-[#2832b1] hover:bg-[#f8f9fd]"
              }`}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".csv,.json"
                className="hidden"
              />
              <div className="w-12 h-12 bg-white border border-[#e2e8f0] flex items-center justify-center text-[#2832b1] mb-3">
                {file ? <FileSpreadsheet className="w-6 h-6" /> : <UploadCloud className="w-6 h-6" />}
              </div>
              <div className="text-sm font-extrabold text-[#0b132b]">
                {file ? file.name : "Drop CSV or JSON file here, or click to browse"}
              </div>
              <div className="font-mono text-[11px] text-[#5a6a85] mt-1.5">
                {file
                  ? `${(file.size / 1024).toFixed(1)} KB · ${file.name.toUpperCase().endsWith(".JSON") ? "JSON PAYLOAD" : "CSV UTF-8 / BOM"}`
                  : "UTF-8 & UTF-8 BOM supported · Standard 35-column specification"}
              </div>
            </div>

            {/* Validation Progress Bar */}
            {previewLoading && (
              <div className="space-y-1.5">
                <div className="flex justify-between font-mono text-[10px] font-bold text-[#2832b1] uppercase">
                  <span>Parsing &amp; Validating Spatial Coordinates...</span>
                  <span>RUNNING DRY-RUN</span>
                </div>
                <div className="w-full h-1.5 bg-[#eef1ff] overflow-hidden">
                  <div className="h-full w-2/3 bg-[#2832b1] animate-pulse" />
                </div>
              </div>
            )}

            {previewError && (
              <div className="p-3.5 border border-rose-200 bg-rose-50 text-xs text-rose-700 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span className="font-medium">{previewError}</span>
              </div>
            )}

            {/* File Telemetry & Controls */}
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#e8ecf4]">
              <div className="font-mono text-[11px] text-[#5a6a85]">
                {file ? "READY FOR DRY-RUN VALIDATION" : "NO FILE STAGED"}
              </div>
              <div className="flex items-center gap-2">
                {file && (
                  <button
                    type="button"
                    onClick={resetAll}
                    className="px-3 py-2 border border-[#e2e8f0] text-xs font-semibold text-[#5a6a85] hover:text-[#0b132b] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                {file && !previewData && (
                  <button
                    type="button"
                    onClick={runPreview}
                    disabled={previewLoading}
                    className="px-5 py-2 bg-[#2832b1] hover:bg-[#1b2282] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{previewLoading ? "Validating..." : "Validate & Preview"}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right (5 Cols): Always-Live Tabbed 35-Column Schema Inspector */}
          <aside className="lg:col-span-5 bg-[#f8f9fd]/50 flex flex-col">
            <div className="px-5 py-3.5 border-b border-[#e2e8f0] flex items-center justify-between">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#0b132b]">
                35-Column Schema Reference
              </span>
              <span className="font-mono text-[10px] text-[#e17942] font-bold">v2.0 SPEC</span>
            </div>

            <div className="grid grid-cols-3 border-b border-[#e2e8f0] bg-white divide-x divide-[#e2e8f0]">
              {(
                [
                  { key: "company", label: "Company", icon: Building2 },
                  { key: "office", label: "Office", icon: MapPin },
                  { key: "job", label: "Job Role", icon: Briefcase },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = schemaTab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setSchemaTab(t.key)}
                    className={`py-2.5 px-2 text-[11px] font-mono font-bold uppercase flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      active ? "bg-[#2832b1] text-white" : "text-[#5a6a85] hover:text-[#0b132b]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-5 divide-y divide-[#e8ecf4] flex-1">
              {SCHEMA_SECTIONS[schemaTab].cols.map((col) => (
                <div key={col.name} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <code className="font-mono text-xs font-bold text-[#0b132b]">{col.name}</code>
                    {col.req && (
                      <span className="font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 bg-[#fff3ec] text-[#c45e28]">
                        REQUIRED
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#5a6a85] mt-0.5">{col.note}</p>
                </div>
              ))}
            </div>
          </aside>
        </section>
      )}

      {/* 5. Stage 2 Output: Validation Summary & Expandable Inspection Stream */}
      {previewData && !confirmResult && (
        <section className="space-y-5">
          {/* Proportional Validation Ratio Strip (Replaces 4 KPI Cards) */}
          <div className="bg-white border border-[#e2e8f0]">
            <div className="h-1.5 w-full bg-rose-500 flex overflow-hidden">
              <div className="bg-emerald-600 h-full transition-all duration-500" style={{ width: `${validPct}%` }} />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 sm:divide-x divide-[#e2e8f0]">
              <div className="p-4">
                <span className="font-mono text-[10px] uppercase text-[#5a6a85] block">Total Scanned</span>
                <span className="text-3xl font-black text-[#0b132b] font-mono tabular-nums">
                  {previewData.total_records}
                </span>
              </div>
              <div className="p-4">
                <span className="font-mono text-[10px] uppercase text-emerald-700 font-bold block">Valid &amp; Accepted</span>
                <span className="text-3xl font-black text-emerald-600 font-mono tabular-nums">
                  {previewData.accepted_count}
                </span>
              </div>
              <div className="p-4">
                <span className="font-mono text-[10px] uppercase text-rose-700 font-bold block">Rejected / Issues</span>
                <span className="text-3xl font-black text-rose-600 font-mono tabular-nums">
                  {previewData.rejected_count}
                </span>
              </div>
              <div className="p-4 text-xs font-mono space-y-1">
                <div className="text-[10px] uppercase text-[#2832b1] font-bold">Entity Impact Diff</div>
                <div className="text-[#0b132b]">
                  Cos: <strong className="text-emerald-700">+{previewData.new_companies_count ?? 0}</strong> / ~{previewData.existing_companies_count ?? 0}
                </div>
                <div className="text-[#0b132b]">
                  Off: <strong className="text-[#2832b1]">+{previewData.new_offices_count ?? 0}</strong> · Jobs: <strong className="text-[#e17942]">+{previewData.new_jobs_count ?? 0}</strong>
                </div>
              </div>
            </div>
          </div>

          {confirmError && (
            <div className="p-3.5 border border-rose-200 bg-rose-50 text-xs text-rose-700 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-rose-500 mt-0.5 shrink-0" />
              <span className="font-medium">{confirmError}</span>
            </div>
          )}

          {/* Action Control Strip + Filter Switch */}
          <div className="bg-white border border-[#e2e8f0] px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="inline-flex border border-[#e2e8f0] bg-[#f8f9fd]">
              {[
                { key: "all" as const, label: `All (${previewData.total_records})` },
                { key: "valid" as const, label: `Valid (${previewData.accepted_count})` },
                { key: "issues" as const, label: `Issues (${previewData.rejected_count})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setRowFilter(tab.key)}
                  className={`px-3 py-1.5 text-[11px] font-mono font-bold uppercase cursor-pointer transition-colors ${
                    rowFilter === tab.key
                      ? "bg-[#2832b1] text-white"
                      : "text-[#5a6a85] hover:text-[#0b132b]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              {previewData.rejected_count > 0 && (
                <button
                  type="button"
                  onClick={downloadInvalidRowsReport}
                  className="px-3.5 py-2 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Invalid Rows ({previewData.rejected_count})</span>
                </button>
              )}

              <button
                type="button"
                onClick={resetAll}
                className="px-3.5 py-2 border border-[#e2e8f0] bg-white hover:border-[#0b132b] text-xs font-semibold text-[#5a6a85] cursor-pointer"
              >
                Reset
              </button>

              <button
                type="button"
                disabled={previewData.accepted_count === 0}
                onClick={() => setConfirmDrawerOpen((prev) => !prev)}
                className="px-5 py-2 bg-[#2832b1] hover:bg-[#1b2282] disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Database className="w-4 h-4" />
                <span>Commit {previewData.accepted_count} Validated Records</span>
              </button>
            </div>
          </div>

          {/* Inline Atomic Commit Confirmation Band */}
          {confirmDrawerOpen && (
            <div className="bg-[#eef1ff]/70 border border-[#2832b1] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in duration-150">
              <div className="space-y-1">
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2832b1]">
                  ATOMIC TRANSACTION READY
                </div>
                <p className="text-xs text-[#0b132b] font-semibold">
                  Insert {previewData.accepted_count} validated records (+{previewData.new_companies_count ?? 0} companies, +{previewData.new_offices_count ?? 0} offices, +{previewData.new_jobs_count ?? 0} jobs) into PostgreSQL?
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={confirming}
                  onClick={() => setConfirmDrawerOpen(false)}
                  className="px-4 py-2 bg-white border border-[#e2e8f0] text-xs font-semibold text-[#5a6a85] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={confirming}
                  onClick={runConfirm}
                  className="px-5 py-2 bg-[#2832b1] hover:bg-[#1b2282] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  {confirming ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5" />}
                  <span>Execute Ingestion</span>
                </button>
              </div>
            </div>
          )}

          {/* Expandable Row Validation Stream */}
          <div className="bg-white border border-[#e2e8f0] divide-y divide-[#e8ecf4]">
            {filteredPreviewItems.map((item, idx) => {
              const rowKey = item.row_number ?? idx + 1;
              const isExpanded = Boolean(expandedRows[rowKey]);
              return (
                <div
                  key={`row-${rowKey}`}
                  className={item.valid ? "hover:bg-[#f8f9fd]" : "bg-rose-50/40 hover:bg-rose-50/70"}
                >
                  <div
                    onClick={() => setExpandedRows((prev) => ({ ...prev, [rowKey]: !prev[rowKey] }))}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs font-bold text-[#5a6a85] w-10 shrink-0">
                        #{rowKey}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-extrabold text-[#0b132b]">{item.company_name}</span>
                          <span
                            className={`font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 ${
                              item.is_duplicate_company
                                ? "bg-[#eef1ff] text-[#2832b1]"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {item.is_duplicate_company ? "Reuse Co" : "New Co"}
                          </span>
                          {(item.locality || item.office_name) && (
                            <span className="text-[11px] font-mono text-[#5a6a85]">
                              · {item.locality || item.office_name}
                            </span>
                          )}
                          {item.job_title && (
                            <span className="text-[11px] font-semibold text-[#2832b1]">
                              · {item.job_title}
                            </span>
                          )}
                        </div>
                        {!item.valid && item.issues?.length > 0 && (
                          <div className="text-[11px] text-rose-700 font-medium mt-0.5">
                            {item.issues.join(" · ")}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center">
                      {item.valid ? (
                        <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> VALID
                        </span>
                      ) : (
                        <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 inline-flex items-center gap-1">
                          <XCircle className="w-3 h-3" /> ISSUES ({item.issues?.length || 0})
                        </span>
                      )}
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-[#5a6a85]" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-[#5a6a85]" />
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-5 pb-4 pt-1 ml-12 border-t border-dashed border-[#e2e8f0] text-[11px] font-mono text-[#5a6a85] grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div>SLUG: <strong className="text-[#0b132b]">{item.company_slug || "—"}</strong></div>
                      <div>OFFICE: <strong className="text-[#0b132b]">{item.locality || item.office_name || "None"}</strong></div>
                      <div>VACANCIES: <strong className="text-[#0b132b]">{item.vacancies ?? "N/A"}</strong></div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
