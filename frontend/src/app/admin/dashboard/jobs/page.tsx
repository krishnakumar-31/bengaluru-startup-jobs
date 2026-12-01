"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Briefcase,
  Search,
  Plus,
  ExternalLink,
  Edit,
  Trash2,
  AlertTriangle,
  Building2,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RotateCcw,
  Layers,
  List,
  ChevronDown,
} from "lucide-react";
import { adminGetJobs, adminSetJobStatus, adminDeleteJob } from "@/lib/admin-api";
import { ApiJob, PaginatedJobsResponse } from "@/types/api";

const CORRIDOR_FILTERS = [
  "Koramangala",
  "HSR Layout",
  "Indiranagar",
  "Bellandur",
  "Whitefield",
  "Electronic City",
];

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState<ApiJob[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(12);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [localityFilter, setLocalityFilter] = useState("");
  const [groupMode, setGroupMode] = useState<"corridor" | "list">("corridor");
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Split-screen reading pane selection
  const [selectedJob, setSelectedJob] = useState<ApiJob | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      setActionError(null);
      const res: PaginatedJobsResponse = await adminGetJobs({
        page,
        limit,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        locality: localityFilter.trim() || undefined,
      });
      setJobs(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages || Math.ceil(res.total / limit) || 1);
      setSelectedJob((prev) => {
        if (!res.items.length) return null;
        if (prev) {
          const match = res.items.find((j) => j.id === prev.id);
          if (match) return match;
        }
        return res.items[0];
      });
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Failed to load jobs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, statusFilter, localityFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchJobs();
  };

  const handleResetFilters = () => {
    setSearch("");
    setLocalityFilter("");
    setStatusFilter("");
    setPage(1);
  };

  const handleChangeStatus = async (job: ApiJob, nextStatus: "active" | "closed" | "expired") => {
    if (job.status === nextStatus) return;
    try {
      setStatusUpdating(true);
      await adminSetJobStatus(job.id, nextStatus);
      setJobs((prev) =>
        prev.map((j) =>
          j.id === job.id ? { ...j, status: nextStatus, is_active: nextStatus === "active" } : j
        )
      );
      if (selectedJob?.id === job.id) {
        setSelectedJob((prev) =>
          prev ? { ...prev, status: nextStatus, is_active: nextStatus === "active" } : null
        );
      }
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Failed to update vacancy status");
    } finally {
      setStatusUpdating(false);
    }
  };

  const confirmDelete = async () => {
    if (!selectedJob) return;
    try {
      setDeleting(true);
      setActionError(null);
      await adminDeleteJob(selectedJob.id);
      setConfirmDeleteOpen(false);
      setSelectedJob(null);
      fetchJobs();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Failed to delete job");
    } finally {
      setDeleting(false);
    }
  };

  const formatSalary = (min?: number | null, max?: number | null, curr?: string | null) => {
    if (!min && !max) return "Undisclosed";
    const c = curr || "INR";
    if (min && max) return `${c} ${(min / 100000).toFixed(1)}L – ${(max / 100000).toFixed(1)}L`;
    if (min) return `${c} ${(min / 100000).toFixed(1)}L+`;
    if (max) return `Up to ${c} ${(max / 100000).toFixed(1)}L`;
    return "Undisclosed";
  };

  const groupedByCorridor = useMemo(() => {
    const groups = new Map<string, ApiJob[]>();
    for (const j of jobs) {
      const loc = j.locality || j.office?.locality || "Bengaluru General";
      const existing = groups.get(loc);
      if (existing) {
        existing.push(j);
      } else {
        groups.set(loc, [j]);
      }
    }
    return Array.from(groups.entries()).sort((a, b) => b[1].length - a[1].length);
  }, [jobs]);

  const hasFilters = Boolean(search || statusFilter || localityFilter);

  const renderJobRow = (job: ApiJob) => {
    const isSelected = selectedJob?.id === job.id;
    return (
      <div
        key={job.id}
        onClick={() => {
          setSelectedJob(job);
          setConfirmDeleteOpen(false);
        }}
        className={`px-5 py-4 cursor-pointer transition-colors group ${
          isSelected
            ? "bg-[#eef1ff]/60 border-l-4 border-l-[#2832b1]"
            : "hover:bg-[#f8f9fd]"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  job.status === "active"
                    ? "bg-emerald-500"
                    : job.status === "closed"
                    ? "bg-slate-400"
                    : "bg-[#e17942]"
                }`}
                title={`Status: ${job.status}`}
              />
              <h3 className="text-sm sm:text-base font-extrabold tracking-tight text-[#0b132b] group-hover:text-[#2832b1] truncate transition-colors">
                {job.title}
              </h3>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono text-[#5a6a85] mt-1 pl-4 flex-wrap">
              <span className="font-sans font-semibold text-[#0b132b]">
                {job.company?.name || "Startup"}
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-[#2832b1]">{job.locality || job.office?.locality || "Bengaluru"}</span>
              <span className="text-slate-300">·</span>
              <span className="uppercase">{job.work_mode || "in-office"}</span>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="font-mono text-xs font-black text-[#0b132b] tabular-nums">
              {formatSalary(job.salary_min, job.salary_max, job.currency)}
            </div>
            <div className="font-mono text-[10px] text-[#5a6a85] mt-0.5">
              {job.vacancies || 1} {job.vacancies === 1 ? "OPENING" : "OPENINGS"}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-16">
      {/* 1. Editorial Header + Natural Underlined Search */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#e2e8f0] pb-6">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-[#5a6a85] mb-1.5">
            <span className="text-[#2832b1] font-bold">03 // OPPORTUNITY EXPLORATION</span>
            <span className="text-slate-300">·</span>
            <span>{total} INDEXED VACANCIES</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#0b132b]">
            Bengaluru Hiring Workspace
          </h1>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-4 w-full lg:w-auto">
          <form onSubmit={handleSearchSubmit} className="relative min-w-[260px] sm:min-w-[320px]">
            <Search className="w-4 h-4 text-[#2832b1] absolute left-0 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search role title, startup, or skill..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-transparent border-b-2 border-[#e2e8f0] focus:border-[#2832b1] pl-7 pr-14 py-2 text-xs font-medium text-[#0b132b] placeholder-slate-400 focus:outline-none transition-colors"
            />
            <button
              type="submit"
              className="absolute right-0 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold uppercase text-[#2832b1] hover:underline cursor-pointer"
            >
              FIND
            </button>
          </form>

          <Link
            href="/admin/dashboard/jobs/new"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#2832b1] hover:bg-[#1b2282] text-white text-xs font-bold tracking-wide transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Post Vacancy</span>
          </Link>
        </div>
      </section>

      {actionError && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <span>{actionError}</span>
        </div>
      )}

      {/* 2. Architectural Control Band: Grouping Mode + Status Switch + Corridor Chips */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-[#e2e8f0] px-4 py-3">
        <div className="flex items-center gap-3 flex-wrap">
          {/* View Mode Toggle */}
          <div className="inline-flex border border-[#e2e8f0] bg-[#f8f9fd]">
            <button
              type="button"
              onClick={() => setGroupMode("corridor")}
              className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer ${
                groupMode === "corridor" ? "bg-[#0b132b] text-white" : "text-[#5a6a85] hover:text-[#0b132b]"
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>By Corridor</span>
            </button>
            <button
              type="button"
              onClick={() => setGroupMode("list")}
              className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer ${
                groupMode === "list" ? "bg-[#0b132b] text-white" : "text-[#5a6a85] hover:text-[#0b132b]"
              }`}
            >
              <List className="w-3 h-3" />
              <span>Chronological</span>
            </button>
          </div>

          {/* Status Strip */}
          <div className="inline-flex border border-[#e2e8f0] bg-[#f8f9fd]">
            {[
              { key: "", label: "All" },
              { key: "active", label: "Active" },
              { key: "closed", label: "Closed" },
              { key: "expired", label: "Expired" },
            ].map((st) => (
              <button
                key={st.key || "all"}
                type="button"
                onClick={() => {
                  setStatusFilter(st.key);
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase cursor-pointer transition-colors ${
                  statusFilter === st.key
                    ? "bg-[#2832b1] text-white"
                    : "text-[#5a6a85] hover:text-[#0b132b]"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Corridor Quick Chips */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setLocalityFilter("");
              setPage(1);
            }}
            className={`px-2.5 py-1 text-[11px] font-medium border cursor-pointer transition-colors ${
              localityFilter === ""
                ? "border-[#2832b1] bg-[#eef1ff] text-[#2832b1] font-bold"
                : "border-[#e2e8f0] text-[#5a6a85]"
            }`}
          >
            All Corridors
          </button>
          {CORRIDOR_FILTERS.map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => {
                setLocalityFilter(localityFilter === loc ? "" : loc);
                setPage(1);
              }}
              className={`px-2.5 py-1 text-[11px] font-medium border cursor-pointer transition-colors ${
                localityFilter === loc
                  ? "border-[#e17942] bg-[#fff3ec] text-[#c45e28] font-bold"
                  : "border-[#e2e8f0] text-[#5a6a85] hover:border-[#e17942]"
              }`}
            >
              {loc}
            </button>
          ))}
          {hasFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="ml-1 px-2 py-1 text-[10px] font-mono font-bold text-[#e17942] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>RESET</span>
            </button>
          )}
        </div>
      </section>

      {/* 3. Full-Height Split Exploration Workspace */}
      <section className="bg-white border border-[#e2e8f0] grid grid-cols-1 lg:grid-cols-12 min-h-[600px] divide-y lg:divide-y-0 lg:divide-x divide-[#e2e8f0]">
        {/* Left (6 Cols): Corridor-Grouped or Flat Opportunity Index */}
        <div className="lg:col-span-6 flex flex-col justify-between">
          {loading ? (
            <div className="py-24 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-6 h-6 text-[#2832b1] animate-spin" />
              <span className="font-mono text-[11px] uppercase tracking-widest text-[#5a6a85]">
                Indexing Opportunities...
              </span>
            </div>
          ) : jobs.length === 0 ? (
            <div className="py-24 text-center max-w-sm mx-auto px-6">
              <Briefcase className="w-8 h-8 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-[#0b132b]">No Openings Found</h3>
              <p className="text-xs text-[#5a6a85] mt-1 mb-4">
                Clear active search or corridor filters to explore available vacancies.
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-4 py-2 border border-[#2832b1] text-[#2832b1] text-xs font-bold hover:bg-[#eef1ff] cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : groupMode === "corridor" ? (
            <div className="divide-y divide-[#e2e8f0]">
              {groupedByCorridor.map(([corridor, corridorJobs]) => {
                const isCollapsed = Boolean(collapsedGroups[corridor]);
                return (
                  <div key={corridor}>
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedGroups((prev) => ({ ...prev, [corridor]: !prev[corridor] }))
                      }
                      className="w-full px-5 py-2.5 bg-[#f8f9fd] hover:bg-[#eef1ff]/50 flex items-center justify-between border-b border-[#e8ecf4] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#e17942]" />
                        <span className="font-mono text-xs font-black uppercase tracking-wider text-[#0b132b]">
                          {corridor}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-[10px] text-[#5a6a85]">
                        <span>{corridorJobs.length} ROLES</span>
                        {isCollapsed ? (
                          <ChevronRight className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </div>
                    </button>
                    {!isCollapsed && (
                      <div className="divide-y divide-[#e8ecf4]">
                        {corridorJobs.map(renderJobRow)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="divide-y divide-[#e8ecf4]">{jobs.map(renderJobRow)}</div>
          )}

          {/* Pagination */}
          {total > limit && (
            <div className="px-5 py-3 border-t border-[#e2e8f0] bg-[#f8f9fd] flex items-center justify-between text-xs font-mono text-[#5a6a85]">
              <span>
                PAGE {page} / {totalPages} ({total} ROLES)
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1 border border-[#e2e8f0] bg-white hover:border-[#2832b1] disabled:opacity-40 text-[#0b132b] cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5 inline" /> PREV
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-2.5 py-1 border border-[#e2e8f0] bg-white hover:border-[#2832b1] disabled:opacity-40 text-[#0b132b] cursor-pointer"
                >
                  NEXT <ChevronRight className="w-3.5 h-3.5 inline" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right (6 Cols): Split-Screen Expressive Opportunity Inspector */}
        <aside className="lg:col-span-6 bg-[#f8f9fd]/40 flex flex-col justify-between">
          {selectedJob ? (
            <div className="p-6 lg:p-8 flex-1 flex flex-col justify-between space-y-6">
              <div className="space-y-6">
                {/* Role Editorial Header */}
                <div className="pb-5 border-b border-[#e2e8f0] flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-[#5a6a85] mb-1.5">
                      <span className="text-[#2832b1] font-bold">ROLE SPECIFICATION</span>
                      <span className="text-slate-300">·</span>
                      <span>#{selectedJob.id}</span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#0b132b] leading-tight">
                      {selectedJob.title}
                    </h2>
                    <div className="flex items-center gap-2 mt-2 text-xs text-[#5a6a85]">
                      <Building2 className="w-4 h-4 text-[#2832b1]" />
                      <span className="font-bold text-[#0b132b]">
                        {selectedJob.company?.name || "Startup"}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono text-[#e17942] font-semibold">
                        {selectedJob.locality || selectedJob.office?.locality || "Bengaluru"}
                      </span>
                    </div>
                  </div>

                  {/* Interactive 3-State Status Switcher */}
                  <div className="inline-flex border border-[#e2e8f0] bg-white shrink-0 self-start">
                    {(["active", "closed", "expired"] as const).map((st) => {
                      const active = selectedJob.status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          disabled={statusUpdating}
                          onClick={() => handleChangeStatus(selectedJob, st)}
                          className={`px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase cursor-pointer transition-colors ${
                            active
                              ? st === "active"
                                ? "bg-emerald-600 text-white"
                                : st === "closed"
                                ? "bg-[#0b132b] text-white"
                                : "bg-[#e17942] text-white"
                              : "text-[#5a6a85] hover:text-[#0b132b]"
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Expressive Compensation & Headcount Band */}
                <div className="bg-white border border-[#e2e8f0] p-5 flex items-center justify-between gap-4">
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#5a6a85] block">
                      Compensation Range
                    </span>
                    <div className="text-2xl sm:text-3xl font-black tracking-tight text-[#2832b1] font-mono tabular-nums mt-1">
                      {formatSalary(selectedJob.salary_min, selectedJob.salary_max, selectedJob.currency)}
                    </div>
                  </div>
                  <div className="text-right border-l border-[#e2e8f0] pl-5">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#5a6a85] block">
                      Headcount
                    </span>
                    <div className="text-2xl font-black text-[#0b132b] font-mono tabular-nums mt-1">
                      {selectedJob.vacancies || 1}
                    </div>
                  </div>
                </div>

                {/* Spec Grid */}
                <div className="border border-[#e2e8f0] bg-white grid grid-cols-2 divide-x divide-y divide-[#e8ecf4] text-xs">
                  <div className="p-3.5">
                    <span className="font-mono text-[10px] uppercase text-[#5a6a85] block">Employment</span>
                    <span className="font-bold text-[#0b132b] capitalize mt-0.5 block">
                      {selectedJob.employment_type?.replace("_", " ")}
                    </span>
                  </div>
                  <div className="p-3.5">
                    <span className="font-mono text-[10px] uppercase text-[#5a6a85] block">Work Mode</span>
                    <span className="font-bold text-[#0b132b] capitalize mt-0.5 block">
                      {selectedJob.work_mode?.replace("_", " ") || "In-office"}
                    </span>
                  </div>
                  <div className="p-3.5">
                    <span className="font-mono text-[10px] uppercase text-[#5a6a85] block">Seniority</span>
                    <span className="font-bold text-[#0b132b] capitalize mt-0.5 block">
                      {selectedJob.experience_level || "Mid"} Level
                    </span>
                  </div>
                  <div className="p-3.5">
                    <span className="font-mono text-[10px] uppercase text-[#5a6a85] block">Office Location</span>
                    <span className="font-bold text-[#0b132b] truncate mt-0.5 block">
                      {selectedJob.office?.name || selectedJob.locality || "Bengaluru"}
                    </span>
                  </div>
                </div>

                {/* Required Stack */}
                {selectedJob.skills && selectedJob.skills.length > 0 && (
                  <div className="space-y-2">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#5a6a85] block">
                      Technical Stack
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedJob.skills.map((skill) => (
                        <span
                          key={skill}
                          className="px-2.5 py-1 bg-white border border-[#e2e8f0] font-mono text-[11px] font-semibold text-[#0b132b]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Role Description */}
                {selectedJob.description && (
                  <div className="space-y-2">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#5a6a85] block">
                      Role Summary
                    </span>
                    <div className="bg-white border border-[#e2e8f0] p-4 text-xs text-[#0b132b]/85 leading-relaxed max-h-40 overflow-y-auto">
                      {selectedJob.description}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Footer + Inline Delete Confirm */}
              <div className="pt-5 border-t border-[#e2e8f0] space-y-3">
                {confirmDeleteOpen ? (
                  <div className="border border-rose-200 bg-rose-50 p-4 flex items-center justify-between gap-4">
                    <div className="text-xs text-rose-800 font-semibold">
                      Permanently delete &ldquo;{selectedJob.title}&rdquo;?
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteOpen(false)}
                        className="px-3 py-1.5 bg-white border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={confirmDelete}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                      >
                        {deleting ? "Deleting..." : "Confirm Delete"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <Link
                      href={`/admin/dashboard/jobs/${selectedJob.id}/edit`}
                      className="flex-1 py-2.5 px-4 bg-[#2832b1] hover:bg-[#1b2282] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit Vacancy Details</span>
                    </Link>

                    {selectedJob.application_url && (
                      <a
                        href={selectedJob.application_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2.5 border border-[#e2e8f0] bg-white hover:border-[#2832b1] text-[#0b132b] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <span>Apply URL</span>
                        <ExternalLink className="w-3.5 h-3.5 text-[#2832b1]" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOpen(true)}
                      className="px-4 py-2.5 border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-[#5a6a85]">
              <Briefcase className="w-8 h-8 text-slate-300 mb-2" />
              <p className="text-xs font-mono uppercase tracking-wider">
                Select any role in the index to inspect compensation &amp; stack
              </p>
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}
