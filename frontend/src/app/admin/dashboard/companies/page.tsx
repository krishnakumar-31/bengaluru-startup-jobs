"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Building2,
  Plus,
  Search,
  Edit2,
  Trash2,
  ExternalLink,
  AlertCircle,
  Loader2,
  RotateCcw,
  MapPin,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";
import { CompanyResponse, PaginatedCompaniesResponse } from "@/types/api";
import {
  adminGetCompanies,
  adminToggleCompanyVerify,
  adminDeleteCompany,
} from "@/lib/admin-api";
import { getCompanyInitials } from "@/lib/formatters";

const INDUSTRIES = [
  "FinTech",
  "Developer Tools",
  "AI / ML",
  "Enterprise SaaS",
  "E-Commerce",
  "HealthTech",
];

export default function AdminCompaniesPage() {
  const [data, setData] = useState<PaginatedCompaniesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [industry, setIndustry] = useState("");
  const [isVerified, setIsVerified] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [activeLetter, setActiveLetter] = useState<string>("ALL");
  const limit = 12;

  // Expanded inline entries & active contextual dossier
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [inspectingCompany, setInspectingCompany] = useState<CompanyResponse | null>(null);

  // Inline delete confirm inside dossier panel
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchCompanies = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminGetCompanies({
        page,
        limit,
        search: search.trim() || undefined,
        industry: industry || undefined,
        is_verified: isVerified === "verified" ? true : isVerified === "unverified" ? false : undefined,
      });
      setData(res);
      setInspectingCompany((prev) => {
        if (!res.items.length) return null;
        if (prev) {
          const found = res.items.find((c) => c.id === prev.id);
          if (found) return found;
        }
        return res.items[0];
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load companies";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, industry, isVerified]);

  useEffect(() => {
    fetchCompanies();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, industry, isVerified]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setActiveLetter("ALL");
    fetchCompanies();
  };

  const handleToggleVerify = async (companyId: number) => {
    try {
      const updated = await adminToggleCompanyVerify(companyId);
      if (inspectingCompany?.id === companyId) {
        setInspectingCompany(updated);
      }
      fetchCompanies();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to toggle verification");
    }
  };

  const handleDeleteConfirm = async (force: boolean = false) => {
    if (!inspectingCompany) return;
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      await adminDeleteCompany(inspectingCompany.id, force);
      setConfirmDeleteOpen(false);
      setInspectingCompany(null);
      fetchCompanies();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete company";
      setDeleteError(msg);
    } finally {
      setDeleteLoading(false);
    }
  };

  const total = data?.total || 0;
  const totalPages = data?.total_pages || 1;

  // Alphabetical Grouping over current directory slice
  const { letters, groupedCompanies } = useMemo(() => {
    const items = data?.items || [];
    const sorted = [...items].sort((a, b) => a.name.localeCompare(b.name));
    const filtered =
      activeLetter === "ALL"
        ? sorted
        : sorted.filter((c) => (c.name.trim()[0] || "#").toUpperCase() === activeLetter);

    const groups: { letter: string; items: CompanyResponse[] }[] = [];
    const letterSet = new Set<string>();

    for (const c of sorted) {
      const ch = (c.name.trim()[0] || "#").toUpperCase();
      letterSet.add(/[A-Z]/.test(ch) ? ch : "#");
    }

    for (const c of filtered) {
      const ch = (c.name.trim()[0] || "#").toUpperCase();
      const key = /[A-Z]/.test(ch) ? ch : "#";
      const last = groups[groups.length - 1];
      if (!last || last.letter !== key) {
        groups.push({ letter: key, items: [c] });
      } else {
        last.items.push(c);
      }
    }

    return {
      letters: Array.from(letterSet).sort(),
      groupedCompanies: groups,
    };
  }, [data, activeLetter]);

  const toggleExpand = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resetFilters = () => {
    setSearch("");
    setIndustry("");
    setIsVerified("all");
    setActiveLetter("ALL");
    setPage(1);
  };

  const hasActiveFilters = Boolean(search || industry || isVerified !== "all" || activeLetter !== "ALL");

  return (
    <div className="space-y-6 pb-16">
      {/* 1. Editorial Directory Header + Integrated Search */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#e2e8f0] pb-6">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-[#5a6a85] mb-1.5">
            <span className="text-[#2832b1] font-bold">02 // STARTUP INDEX</span>
            <span className="text-slate-300">·</span>
            <span>{total} REGISTERED ENTITIES</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#0b132b]">
            Bengaluru Startup Directory
          </h1>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-4 w-full lg:w-auto">
          {/* Natural Underlined Search Input */}
          <form onSubmit={handleSearchSubmit} className="relative min-w-[260px] sm:min-w-[320px]">
            <Search className="w-4 h-4 text-[#2832b1] absolute left-0 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search startup name, slug, or keywords..."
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
            href="/admin/dashboard/companies/new"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#2832b1] hover:bg-[#1b2282] text-white text-xs font-bold tracking-wide transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Register Startup</span>
          </Link>
        </div>
      </section>

      {/* 2. Architectural Filter Band (Status Segmented Strip + Industry Chips + A-Z Jump Index) */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-[#e2e8f0] px-4 py-3">
        <div className="flex items-center gap-4 flex-wrap">
          {/* Verification Filter Strip */}
          <div className="inline-flex border border-[#e2e8f0] bg-[#f8f9fd]">
            {[
              { key: "all", label: "All" },
              { key: "verified", label: "Verified" },
              { key: "unverified", label: "Needs Audit" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setIsVerified(tab.key);
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-[11px] font-mono font-bold uppercase transition-colors cursor-pointer ${
                  isVerified === tab.key
                    ? "bg-[#2832b1] text-white"
                    : "text-[#5a6a85] hover:text-[#0b132b]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Interactive Sector Chips */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setIndustry("");
                setPage(1);
              }}
              className={`px-2.5 py-1 text-[11px] font-medium border transition-colors cursor-pointer ${
                industry === ""
                  ? "border-[#0b132b] bg-[#0b132b] text-white font-bold"
                  : "border-[#e2e8f0] text-[#5a6a85] hover:border-[#0b132b]"
              }`}
            >
              All Sectors
            </button>
            {INDUSTRIES.map((ind) => (
              <button
                key={ind}
                type="button"
                onClick={() => {
                  setIndustry(industry === ind ? "" : ind);
                  setPage(1);
                }}
                className={`px-2.5 py-1 text-[11px] font-medium border transition-colors cursor-pointer ${
                  industry === ind
                    ? "border-[#e17942] bg-[#fff3ec] text-[#c45e28] font-bold"
                    : "border-[#e2e8f0] text-[#5a6a85] hover:border-[#e17942]"
                }`}
              >
                {ind}
              </button>
            ))}
          </div>
        </div>

        {/* Alphabetical Index Quick-Filter + Reset */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveLetter("ALL")}
            className={`px-2 py-0.5 text-[10px] font-mono font-bold border cursor-pointer ${
              activeLetter === "ALL"
                ? "bg-[#2832b1] text-white border-[#2832b1]"
                : "border-[#e2e8f0] text-[#5a6a85]"
            }`}
          >
            A–Z
          </button>
          {letters.map((ltr) => (
            <button
              key={ltr}
              type="button"
              onClick={() => setActiveLetter(activeLetter === ltr ? "ALL" : ltr)}
              className={`w-6 h-6 text-[10px] font-mono font-bold border flex items-center justify-center cursor-pointer transition-colors ${
                activeLetter === ltr
                  ? "bg-[#e17942] text-white border-[#e17942]"
                  : "border-[#e2e8f0] text-[#5a6a85] hover:border-[#2832b1]"
              }`}
            >
              {ltr}
            </button>
          ))}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-2 px-2 py-1 text-[10px] font-mono font-bold text-[#e17942] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>RESET</span>
            </button>
          )}
        </div>
      </section>

      {/* 3. Full-Height Split Directory & Contextual Dossier Inspector */}
      <section className="bg-white border border-[#e2e8f0] grid grid-cols-1 lg:grid-cols-12 min-h-[580px] divide-y lg:divide-y-0 lg:divide-x divide-[#e2e8f0]">
        {/* Left (7 Cols): Alphabetical Expandable Startup Index */}
        <div className="lg:col-span-7 flex flex-col justify-between">
          {loading ? (
            <div className="py-24 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-6 h-6 text-[#2832b1] animate-spin" />
              <span className="font-mono text-[11px] uppercase tracking-widest text-[#5a6a85]">
                Indexing Startups...
              </span>
            </div>
          ) : error ? (
            <div className="py-20 text-center text-rose-600 px-6">
              <AlertCircle className="w-6 h-6 mx-auto mb-2" />
              <p className="text-xs font-medium">{error}</p>
            </div>
          ) : groupedCompanies.length === 0 ? (
            <div className="py-24 text-center max-w-sm mx-auto px-6">
              <Building2 className="w-8 h-8 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-[#0b132b]">No Matching Startups</h3>
              <p className="text-xs text-[#5a6a85] mt-1 mb-4">
                Adjust your search keywords, sector filter, or letter selection.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 border border-[#2832b1] text-[#2832b1] text-xs font-bold hover:bg-[#eef1ff] transition cursor-pointer"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[#e8ecf4]">
              {groupedCompanies.map((group) => (
                <div key={group.letter}>
                  {/* Letter Index Marker */}
                  <div className="px-5 py-1.5 bg-[#f8f9fd] border-b border-[#e8ecf4] flex items-center justify-between">
                    <span className="font-mono text-xs font-black text-[#2832b1]">
                      {group.letter}
                    </span>
                    <span className="font-mono text-[10px] text-[#5a6a85]">
                      {group.items.length} {group.items.length === 1 ? "ENTITY" : "ENTITIES"}
                    </span>
                  </div>

                  {/* Directory Entries */}
                  <div className="divide-y divide-[#e8ecf4]">
                    {group.items.map((company) => {
                      const isSelected = inspectingCompany?.id === company.id;
                      const isExpanded = Boolean(expandedIds[company.id]);
                      return (
                        <div
                          key={company.id}
                          onClick={() => {
                            setInspectingCompany(company);
                            setConfirmDeleteOpen(false);
                            setDeleteError(null);
                          }}
                          className={`transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-[#eef1ff]/55 border-l-4 border-l-[#2832b1]"
                              : "hover:bg-[#f8f9fd]"
                          }`}
                        >
                          <div className="px-5 py-4 flex items-center justify-between gap-4">
                            <div className="flex items-start gap-3.5 min-w-0">
                              <span className="font-mono text-sm font-black text-[#2832b1]/80 bg-[#eef1ff] w-10 h-10 flex items-center justify-center shrink-0 border border-[#2832b1]/15">
                                {getCompanyInitials(company.name)}
                              </span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2.5 flex-wrap">
                                  <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-[#0b132b] truncate">
                                    {company.name}
                                  </h3>
                                  <span
                                    className={`inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase ${
                                      company.is_verified ? "text-emerald-700" : "text-[#c45e28]"
                                    }`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        company.is_verified ? "bg-emerald-600" : "bg-[#e17942]"
                                      }`}
                                    />
                                    {company.is_verified ? "Verified" : "Pending"}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2 text-[11px] font-mono text-[#5a6a85] mt-1 flex-wrap">
                                  <span>/{company.slug}</span>
                                  <span className="text-slate-300">·</span>
                                  <span className="font-sans font-semibold text-[#0b132b]">
                                    {company.industry || "Technology"}
                                  </span>
                                  {company.offices?.[0]?.locality && (
                                    <>
                                      <span className="text-slate-300">·</span>
                                      <span className="inline-flex items-center gap-0.5 text-[#2832b1]">
                                        <MapPin className="w-3 h-3" />
                                        {company.offices[0].locality}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => toggleExpand(company.id, e)}
                                className="p-1.5 border border-[#e2e8f0] bg-white hover:border-[#2832b1] text-[#5a6a85] hover:text-[#2832b1] transition-colors cursor-pointer"
                                title={isExpanded ? "Collapse inline summary" : "Expand inline summary"}
                              >
                                {isExpanded ? (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronRight className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Expandable Inline Entry Drawer */}
                          {isExpanded && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="px-5 pb-4 pt-1 ml-14 border-t border-dashed border-[#e2e8f0] text-xs space-y-2 animate-in fade-in duration-150"
                            >
                              {company.description && (
                                <p className="text-[#5a6a85] leading-relaxed line-clamp-2">
                                  {company.description}
                                </p>
                              )}
                              <div className="flex items-center gap-4 flex-wrap font-mono text-[11px]">
                                {company.website && (
                                  <a
                                    href={company.website}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[#2832b1] hover:underline inline-flex items-center gap-1"
                                  >
                                    <span>{company.website.replace(/^https?:\/\//, "")}</span>
                                    <ArrowUpRight className="w-3 h-3" />
                                  </a>
                                )}
                                {company.company_size && (
                                  <span className="text-[#5a6a85]">Size: {company.company_size}</span>
                                )}
                                {company.founded_year && (
                                  <span className="text-[#5a6a85]">Est. {company.founded_year}</span>
                                )}
                                <Link
                                  href={`/admin/dashboard/companies/${company.id}/edit`}
                                  className="text-[#e17942] font-bold hover:underline"
                                >
                                  Edit Profile →
                                </Link>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Bottom Pagination Strip */}
          {total > limit && (
            <div className="px-5 py-3 border-t border-[#e2e8f0] bg-[#f8f9fd] flex items-center justify-between text-xs font-mono text-[#5a6a85]">
              <span>
                PAGE {page} / {totalPages} ({total} TOTAL)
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

        {/* Right (5 Cols): Full-Height Contextual Company Dossier Panel */}
        <aside className="lg:col-span-5 flex flex-col justify-between bg-[#f8f9fd]/40">
          {inspectingCompany ? (
            <div className="p-6 lg:p-7 flex-1 flex flex-col justify-between space-y-6">
              <div className="space-y-6">
                {/* Dossier Header */}
                <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#e2e8f0]">
                  <div>
                    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest mb-1.5">
                      <span className="text-[#2832b1] font-bold">CONTEXTUAL DOSSIER</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-[#5a6a85]">ID #{inspectingCompany.id}</span>
                    </div>
                    <h2 className="text-2xl font-black tracking-tight text-[#0b132b]">
                      {inspectingCompany.name}
                    </h2>
                    <div className="font-mono text-xs text-[#5a6a85] mt-0.5">
                      /{inspectingCompany.slug}
                    </div>
                  </div>

                  {/* Integrated Verification Toggle */}
                  <button
                    type="button"
                    onClick={() => handleToggleVerify(inspectingCompany.id)}
                    className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase border transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${
                      inspectingCompany.is_verified
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                        : "bg-[#fff3ec] text-[#c45e28] border-[#e17942]/30 hover:bg-[#ffe7d9]"
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{inspectingCompany.is_verified ? "Verified" : "Approve Now"}</span>
                  </button>
                </div>

                {/* Swiss Specification Table */}
                <div className="border border-[#e2e8f0] bg-white divide-y divide-[#e8ecf4] text-xs">
                  <div className="px-4 py-2.5 flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase text-[#5a6a85]">Industry Sector</span>
                    <span className="font-bold text-[#0b132b]">{inspectingCompany.industry || "Technology"}</span>
                  </div>
                  <div className="px-4 py-2.5 flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase text-[#5a6a85]">MCA CIN</span>
                    <span className="font-mono text-[#0b132b]">{inspectingCompany.cin || "Not linked"}</span>
                  </div>
                  <div className="px-4 py-2.5 flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase text-[#5a6a85]">Team Scale</span>
                    <span className="font-medium text-[#0b132b]">
                      {inspectingCompany.company_size ? `${inspectingCompany.company_size} employees` : "Unspecified"}
                    </span>
                  </div>
                  <div className="px-4 py-2.5 flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase text-[#5a6a85]">Founded Year</span>
                    <span className="font-mono font-bold text-[#0b132b]">
                      {inspectingCompany.founded_year || "—"}
                    </span>
                  </div>
                  <div className="px-4 py-2.5 flex items-center justify-between gap-4">
                    <span className="font-mono text-[11px] uppercase text-[#5a6a85] shrink-0">Website</span>
                    {inspectingCompany.website ? (
                      <a
                        href={inspectingCompany.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-[#2832b1] hover:underline truncate inline-flex items-center gap-1"
                      >
                        <span className="truncate">{inspectingCompany.website}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="text-slate-400">Not provided</span>
                    )}
                  </div>
                  {inspectingCompany.email && (
                    <div className="px-4 py-2.5 flex items-center justify-between">
                      <span className="font-mono text-[11px] uppercase text-[#5a6a85]">Email</span>
                      <span className="font-mono text-[#0b132b]">{inspectingCompany.email}</span>
                    </div>
                  )}
                </div>

                {/* Company Narrative */}
                {inspectingCompany.description && (
                  <div className="space-y-1.5">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#5a6a85] block">
                      Corporate Summary
                    </span>
                    <p className="text-xs text-[#0b132b]/85 leading-relaxed bg-white border border-[#e2e8f0] p-4">
                      {inspectingCompany.description}
                    </p>
                  </div>
                )}

                {/* Linked Bengaluru Offices */}
                {inspectingCompany.offices && inspectingCompany.offices.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#5a6a85] block">
                      Bengaluru Footprint ({inspectingCompany.offices.length})
                    </span>
                    <div className="border border-[#e2e8f0] bg-white divide-y divide-[#e8ecf4]">
                      {inspectingCompany.offices.map((off) => (
                        <div key={off.id} className="px-3.5 py-2 flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#0b132b]">{off.locality || "Bengaluru"}</span>
                          <span className="font-mono text-[10px] text-[#5a6a85]">
                            {off.is_headquarters ? "HQ" : "BRANCH"} · {off.postal_code || "560xxx"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Contextual Action Footer + Inline Delete Confirm */}
              <div className="pt-5 border-t border-[#e2e8f0] space-y-3">
                {confirmDeleteOpen ? (
                  <div className="border border-rose-200 bg-rose-50 p-4 space-y-3">
                    <div className="text-xs font-bold text-rose-900">
                      Confirm Deletion of &ldquo;{inspectingCompany.name}&rdquo;
                    </div>
                    <p className="text-[11px] text-rose-700 leading-relaxed">
                      Choose Standard Delete (fails if jobs/offices exist) or Force Cascade Delete to remove all linked records.
                    </p>
                    {deleteError && (
                      <div className="text-[11px] text-rose-800 font-semibold bg-white border border-rose-200 p-2">
                        {deleteError}
                      </div>
                    )}
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteOpen(false)}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={deleteLoading}
                        onClick={() => handleDeleteConfirm(false)}
                        className="px-3 py-1.5 text-xs font-bold text-rose-700 bg-white border border-rose-300 hover:bg-rose-100 cursor-pointer"
                      >
                        Standard
                      </button>
                      <button
                        type="button"
                        disabled={deleteLoading}
                        onClick={() => handleDeleteConfirm(true)}
                        className="px-3 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 cursor-pointer"
                      >
                        {deleteLoading ? "Deleting..." : "Force Delete"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5">
                    <Link
                      href={`/admin/dashboard/companies/${inspectingCompany.id}/edit`}
                      className="flex-1 py-2.5 px-4 bg-[#2832b1] hover:bg-[#1b2282] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit Startup Dossier</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteOpen(true);
                        setDeleteError(null);
                      }}
                      className="px-4 py-2.5 border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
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
              <Building2 className="w-8 h-8 text-slate-300 mb-2" />
              <p className="text-xs font-mono uppercase tracking-wider">
                Select a startup entry to inspect dossier
              </p>
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}
