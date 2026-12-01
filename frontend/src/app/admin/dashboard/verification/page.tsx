"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Building2,
  Briefcase,
  Clock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Edit,
  RefreshCw,
  Loader2,
  Sparkles,
  Search,
  MapPin,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Building,
  Globe,
  Link2,
} from "lucide-react";
import {
  adminGetVerificationHub,
  adminToggleCompanyVerify,
  adminSetJobStatus,
  adminGetCandidates,
  adminUpdateCandidateVerification,
  adminPromoteCandidate,
} from "@/lib/admin-api";
import {
  AdminVerificationResponse,
  ApiCompany,
  ApiJob,
  CandidateCompanyItem,
  PaginatedCandidatesResponse,
  CandidateVerificationStatus,
} from "@/types/api";

const BENGALURU_LOCALITIES = [
  "All Localities",
  "Peenya",
  "Koramangala",
  "Indiranagar",
  "JP Nagar",
  "HSR Layout",
  "Whitefield",
  "Electronic City",
  "Bellandur",
  "Marathahalli",
  "Malleshwaram",
  "Rajajinagar",
  "Yeshwanthpur",
  "Yelahanka",
  "Kalyan Nagar",
  "Bannerghatta Road",
];

export default function AdminVerificationPage() {
  const [activeTab, setActiveTab] = useState<
    "mca_candidates" | "companies" | "unverified_jobs" | "expired_jobs"
  >("mca_candidates");

  const [hubData, setHubData] = useState<AdminVerificationResponse | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);

  // MCA Candidates State
  const [candidateData, setCandidateData] = useState<PaginatedCandidatesResponse | null>(null);
  const [candidatesLoading, setCandidatesLoading] = useState(true);
  const [candidatePage, setCandidatePage] = useState<number>(1);
  const [candidateLimit] = useState<number>(20);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterClassification, setFilterClassification] = useState<string>("all");
  const [filterLocality, setFilterLocality] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [excludeRejected, setExcludeRejected] = useState<boolean>(true);
  const [expandedCins, setExpandedCins] = useState<Record<string, boolean>>({});

  // Contextual Evidence Review Panel State
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateCompanyItem | null>(null);
  const [reviewStatus, setReviewStatus] = useState<CandidateVerificationStatus>("Needs Review");
  const [reviewWebsite, setReviewWebsite] = useState<string>("");
  const [reviewEvidenceUrl, setReviewEvidenceUrl] = useState<string>("");
  const [reviewOperatingAddress, setReviewOperatingAddress] = useState<string>("");
  const [reviewOperatingLocality, setReviewOperatingLocality] = useState<string>("");
  const [reviewOperatingPincode, setReviewOperatingPincode] = useState<string>("");
  const [reviewNotes, setReviewNotes] = useState<string>("");
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);
  const [reviewSuccessMsg, setReviewSuccessMsg] = useState<string | null>(null);
  const [reviewErrorMsg, setReviewErrorMsg] = useState<string | null>(null);

  const [promotingCin, setPromotingCin] = useState<string | null>(null);
  const [promoteMessage, setPromoteMessage] = useState<string | null>(null);

  const syncReviewPanel = (candidate: CandidateCompanyItem) => {
    setSelectedCandidate(candidate);
    setReviewStatus(candidate.verification_status);
    setReviewWebsite(candidate.official_website || "");
    setReviewEvidenceUrl(candidate.evidence_url || "");
    setReviewOperatingAddress(candidate.actual_operating_office_address || "");
    setReviewOperatingLocality(candidate.operating_locality || candidate.locality || "");
    setReviewOperatingPincode(candidate.operating_pincode || candidate.postal_code || "");
    setReviewNotes(candidate.reviewer_notes || "");
    setReviewSuccessMsg(null);
    setReviewErrorMsg(null);
  };

  const fetchCandidates = useCallback(
    async (pageToFetch = candidatePage) => {
      try {
        setCandidatesLoading(true);
        setActionError(null);
        const res = await adminGetCandidates({
          page: pageToFetch,
          limit: candidateLimit,
          status: filterStatus !== "all" ? filterStatus : undefined,
          classification: filterClassification !== "all" ? filterClassification : undefined,
          locality: filterLocality !== "All Localities" && filterLocality.trim() ? filterLocality : undefined,
          search: searchQuery.trim() || undefined,
          exclude_rejected: filterStatus === "all" ? excludeRejected : false,
        });
        setCandidateData(res);
        setCandidatePage(res.page);
        if (res.items.length > 0) {
          setSelectedCandidate((prev) => {
            const match = prev ? res.items.find((c) => c.cin === prev.cin) : null;
            const target = match || res.items[0];
            setReviewStatus(target.verification_status);
            setReviewWebsite(target.official_website || "");
            setReviewEvidenceUrl(target.evidence_url || "");
            setReviewOperatingAddress(target.actual_operating_office_address || "");
            setReviewOperatingLocality(target.operating_locality || target.locality || "");
            setReviewOperatingPincode(target.operating_pincode || target.postal_code || "");
            setReviewNotes(target.reviewer_notes || "");
            return target;
          });
        } else {
          setSelectedCandidate(null);
        }
      } catch (err: unknown) {
        setActionError(err instanceof Error ? err.message : "Failed to load candidate companies");
      } finally {
        setCandidatesLoading(false);
      }
    },
    [candidatePage, candidateLimit, filterStatus, filterClassification, filterLocality, searchQuery, excludeRejected]
  );

  const fetchHubData = useCallback(async () => {
    try {
      setActionError(null);
      const res = await adminGetVerificationHub();
      setHubData(res);
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Failed to load verification hub data");
    }
  }, []);

  const handlePromoteCandidate = async (cin: string) => {
    try {
      setPromotingCin(cin);
      setActionError(null);
      setPromoteMessage(null);
      const res = await adminPromoteCandidate(cin);
      setPromoteMessage(res.message);
      fetchCandidates(candidatePage);
      fetchHubData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to promote candidate to PostgreSQL";
      setActionError(msg);
      alert(msg);
    } finally {
      setPromotingCin(null);
    }
  };

  useEffect(() => {
    fetchCandidates(1);
    fetchHubData();
  }, [filterStatus, filterClassification, filterLocality, candidateLimit, excludeRejected, fetchCandidates, fetchHubData]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCandidates(1);
  };

  const handleSaveVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCandidate) return;

    try {
      setSubmittingReview(true);
      setReviewErrorMsg(null);
      setReviewSuccessMsg(null);

      const updated = await adminUpdateCandidateVerification(selectedCandidate.cin, {
        verification_status: reviewStatus,
        official_website: reviewWebsite.trim() || null,
        evidence_url: reviewEvidenceUrl.trim() || null,
        actual_operating_office_address: reviewOperatingAddress.trim() || null,
        operating_locality: reviewOperatingLocality.trim() || null,
        operating_pincode: reviewOperatingPincode.trim() || null,
        reviewer_notes: reviewNotes.trim() || null,
      });

      setSelectedCandidate(updated);
      setReviewSuccessMsg(`Verification decision updated to '${reviewStatus}'.`);
      fetchCandidates(candidatePage);
    } catch (err: unknown) {
      setReviewErrorMsg(err instanceof Error ? err.message : "Failed to update candidate verification");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleVerifyCompany = async (company: ApiCompany) => {
    try {
      setProcessingId(company.id);
      setActionError(null);
      await adminToggleCompanyVerify(company.id);
      fetchHubData();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Failed to verify company");
    } finally {
      setProcessingId(null);
    }
  };

  const handleReactivateJob = async (job: ApiJob) => {
    try {
      setProcessingId(job.id);
      setActionError(null);
      await adminSetJobStatus(job.id, "active");
      fetchHubData();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Failed to reactivate job");
    } finally {
      setProcessingId(null);
    }
  };

  const summary = candidateData?.summary;
  const unverifiedCompanies = hubData?.unverified_companies || [];
  const unverifiedJobs = hubData?.unverified_jobs || [];
  const expiredJobs = hubData?.expired_jobs || [];

  const totalPool = summary?.total_candidates || 1;
  const verifiedPct = summary ? Math.round((summary.verified_count / totalPool) * 100) : 0;
  const reviewPct = summary ? Math.round((summary.needs_review_count / totalPool) * 100) : 0;
  const rejectedPct = summary ? Math.round((summary.rejected_count / totalPool) * 100) : 0;

  return (
    <div className="space-y-6 pb-16">
      {/* 1. Editorial Auditor Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#e2e8f0] pb-6">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-[#5a6a85] mb-1.5">
            <span className="text-[#2832b1] font-bold">06 // AUDITOR WORKSPACE</span>
            <span className="text-slate-300">·</span>
            <span>MCA &amp; PRODUCTION GOVERNANCE</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#0b132b]">
            Verification &amp; Quality Ledger
          </h1>
          <p className="text-xs sm:text-sm text-[#5a6a85] mt-1 max-w-2xl leading-relaxed">
            Compare RoC registered addresses against verified Bengaluru operating premises, attach primary evidence, and promote vetted startups.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            fetchCandidates(candidatePage);
            fetchHubData();
          }}
          className="px-4 py-2 border border-[#e2e8f0] bg-white hover:border-[#2832b1] text-[#0b132b] text-xs font-mono font-bold inline-flex items-center gap-2 transition-colors cursor-pointer self-start lg:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#2832b1]" />
          <span>SYNC ALL QUEUES</span>
        </button>
      </section>

      {actionError && (
        <div className="p-3.5 border border-rose-200 bg-rose-50 text-xs text-rose-700 flex items-start gap-2.5">
          <AlertCircle className="h-4 w-4 text-rose-500 mt-0.5 shrink-0" />
          <span className="font-medium">{actionError}</span>
        </div>
      )}

      {/* 2. Architectural Queue Selector */}
      <nav className="flex flex-wrap border border-[#e2e8f0] bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#e2e8f0]">
        {[
          {
            key: "mca_candidates" as const,
            label: "MCA Candidate Companies",
            count: summary?.total_candidates ?? 500,
            icon: Building,
          },
          {
            key: "companies" as const,
            label: "Production Companies",
            count: unverifiedCompanies.length,
            icon: Building2,
          },
          {
            key: "unverified_jobs" as const,
            label: "Unverified Jobs",
            count: unverifiedJobs.length,
            icon: Briefcase,
          },
          {
            key: "expired_jobs" as const,
            label: "Expired Jobs",
            count: expiredJobs.length,
            icon: Clock,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 min-w-[180px] px-4 py-3 flex items-center justify-between gap-3 text-xs transition-colors cursor-pointer relative ${
                active
                  ? "bg-[#eef1ff]/60 text-[#2832b1] font-bold"
                  : "text-[#5a6a85] hover:bg-[#f8f9fd] hover:text-[#0b132b] font-medium"
              }`}
            >
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </div>
              <span
                className={`font-mono text-xs font-black px-2 py-0.5 ${
                  active ? "bg-[#2832b1] text-white" : "bg-[#f8f9fd] border border-[#e2e8f0] text-[#0b132b]"
                }`}
              >
                {tab.count}
              </span>
              {active && <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2832b1]" />}
            </button>
          );
        })}
      </nav>

      {/* ============================================================================== */}
      {/* TAB 1: MCA Candidate Verification Split Auditor Workspace */}
      {/* ============================================================================== */}
      {activeTab === "mca_candidates" && (
        <div className="space-y-5">
          {/* Interactive Pipeline Telemetry Strip (Replaces 6 KPI Cards) */}
          {summary && (
            <section className="bg-white border border-[#e2e8f0]">
              {/* Proportional Bar */}
              <div className="h-1.5 w-full bg-slate-100 flex overflow-hidden">
                <div className="bg-emerald-600 h-full transition-all duration-500" style={{ width: `${verifiedPct}%` }} />
                <div className="bg-[#e17942] h-full transition-all duration-500" style={{ width: `${reviewPct}%` }} />
                <div className="bg-rose-500 h-full transition-all duration-500" style={{ width: `${rejectedPct}%` }} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-[#e8ecf4]">
                <button
                  type="button"
                  onClick={() => setFilterStatus("all")}
                  className={`p-3.5 text-left transition-colors cursor-pointer ${
                    filterStatus === "all" ? "bg-[#f8f9fd]" : "hover:bg-[#f8f9fd]/60"
                  }`}
                >
                  <span className="font-mono text-[10px] uppercase text-[#5a6a85] block">Total Pool</span>
                  <span className="text-2xl font-black text-[#0b132b] font-mono tabular-nums">
                    {summary.total_candidates}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setFilterStatus(filterStatus === "Needs Review" ? "all" : "Needs Review")}
                  className={`p-3.5 text-left transition-colors cursor-pointer ${
                    filterStatus === "Needs Review" ? "bg-[#fff3ec]" : "hover:bg-[#f8f9fd]/60"
                  }`}
                >
                  <span className="font-mono text-[10px] uppercase text-[#c45e28] block font-bold">Needs Review</span>
                  <span className="text-2xl font-black text-[#e17942] font-mono tabular-nums">
                    {summary.needs_review_count}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setFilterStatus(filterStatus === "Verified" ? "all" : "Verified")}
                  className={`p-3.5 text-left transition-colors cursor-pointer ${
                    filterStatus === "Verified" ? "bg-emerald-50" : "hover:bg-[#f8f9fd]/60"
                  }`}
                >
                  <span className="font-mono text-[10px] uppercase text-emerald-700 block font-bold">Verified</span>
                  <span className="text-2xl font-black text-emerald-700 font-mono tabular-nums">
                    {summary.verified_count}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setExcludeRejected(false);
                    setFilterStatus(filterStatus === "Rejected" ? "all" : "Rejected");
                  }}
                  className={`p-3.5 text-left transition-colors cursor-pointer ${
                    filterStatus === "Rejected" ? "bg-rose-50" : "hover:bg-[#f8f9fd]/60"
                  }`}
                >
                  <span className="font-mono text-[10px] uppercase text-rose-700 block font-bold">Rejected</span>
                  <span className="text-2xl font-black text-rose-600 font-mono tabular-nums">
                    {summary.rejected_count}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setFilterClassification(filterClassification === "startup" ? "all" : "startup")
                  }
                  className={`p-3.5 text-left transition-colors cursor-pointer ${
                    filterClassification === "startup" ? "bg-[#eef1ff]" : "hover:bg-[#f8f9fd]/60"
                  }`}
                >
                  <span className="font-mono text-[10px] uppercase text-[#2832b1] block font-bold">Startups</span>
                  <span className="text-2xl font-black text-[#2832b1] font-mono tabular-nums">
                    {summary.startup_count}
                  </span>
                </button>

                <div className="p-3.5 text-left">
                  <span className="font-mono text-[10px] uppercase text-[#5a6a85] block font-bold">Office Confirmed</span>
                  <span className="text-2xl font-black text-[#0b132b] font-mono tabular-nums">
                    {summary.operating_office_confirmed_count}
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* Filter Strip */}
          <section className="bg-white border border-[#e2e8f0] p-4 space-y-3">
            <form onSubmit={handleSearchSubmit} className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#2832b1] absolute left-0 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search candidate name, legal name, CIN, or registered address..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-transparent border-b border-[#e2e8f0] focus:border-[#2832b1] pl-7 pr-4 py-2 text-xs text-[#0b132b] placeholder-slate-400 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="border border-[#e2e8f0] bg-[#f8f9fd] px-3 py-1.5 text-xs font-medium text-[#0b132b] focus:border-[#2832b1] focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="Needs Review">Needs Review</option>
                  <option value="Verified">Verified Only</option>
                  <option value="Rejected">Rejected Only</option>
                </select>

                <select
                  value={filterClassification}
                  onChange={(e) => setFilterClassification(e.target.value)}
                  className="border border-[#e2e8f0] bg-[#f8f9fd] px-3 py-1.5 text-xs font-medium text-[#0b132b] focus:border-[#2832b1] focus:outline-none"
                >
                  <option value="all">All Classifications</option>
                  <option value="startup">Tech Startups</option>
                  <option value="established_company">Established Companies</option>
                  <option value="uncertain_for_review">Uncertain for Review</option>
                </select>

                <select
                  value={filterLocality}
                  onChange={(e) => setFilterLocality(e.target.value)}
                  className="border border-[#e2e8f0] bg-[#f8f9fd] px-3 py-1.5 text-xs font-medium text-[#0b132b] focus:border-[#2832b1] focus:outline-none"
                >
                  {BENGALURU_LOCALITIES.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#2832b1] hover:bg-[#1b2282] text-white text-xs font-bold cursor-pointer"
                >
                  Apply
                </button>
              </div>
            </form>

            <div className="flex items-center justify-between pt-2 border-t border-[#e8ecf4] text-xs flex-wrap gap-2">
              <label className="flex items-center gap-2 cursor-pointer text-[#5a6a85] hover:text-[#0b132b] select-none">
                <input
                  type="checkbox"
                  checked={excludeRejected}
                  onChange={(e) => setExcludeRejected(e.target.checked)}
                  className="h-3.5 w-3.5 border-slate-300 text-[#2832b1] focus:ring-[#2832b1]"
                />
                <span className="font-medium">Exclude Rejected / Ineligible Candidates from Active Queue</span>
              </label>

              {promoteMessage && (
                <span className="text-emerald-700 font-bold inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{promoteMessage}</span>
                </span>
              )}
            </div>
          </section>

          {/* Split Auditor Queue (Left 6 Cols) + Side-by-Side Comparison & Evidence Panel (Right 6 Cols) */}
          <section className="bg-white border border-[#e2e8f0] grid grid-cols-1 lg:grid-cols-12 min-h-[640px] divide-y lg:divide-y-0 lg:divide-x divide-[#e2e8f0]">
            {/* Left (6 Cols): Expandable Verification Queue */}
            <div className="lg:col-span-6 flex flex-col justify-between">
              {candidatesLoading ? (
                <div className="py-24 flex flex-col items-center justify-center space-y-3">
                  <Loader2 className="h-6 w-6 text-[#2832b1] animate-spin" />
                  <span className="font-mono text-[11px] uppercase tracking-widest text-[#5a6a85]">
                    Loading Verification Queue...
                  </span>
                </div>
              ) : !candidateData || candidateData.items.length === 0 ? (
                <div className="py-20 px-6 text-center space-y-2">
                  <ShieldCheck className="h-9 w-9 text-emerald-600 mx-auto" />
                  <h4 className="text-sm font-bold text-[#0b132b]">Candidate Queue Clear</h4>
                  <p className="text-xs text-[#5a6a85] max-w-sm mx-auto">
                    No MCA candidate records match your active filter criteria.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setFilterStatus("all");
                      setFilterClassification("all");
                      setFilterLocality("All Localities");
                      setExcludeRejected(true);
                    }}
                    className="mt-2 px-3 py-1.5 border border-[#2832b1] text-[#2832b1] text-xs font-bold hover:bg-[#eef1ff] cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#e8ecf4]">
                  {candidateData.items.map((candidate) => {
                    const isSelected = selectedCandidate?.cin === candidate.cin;
                    const isExpanded = Boolean(expandedCins[candidate.cin]);
                    const isStartup = candidate.entity_classification === "startup";

                    return (
                      <div
                        key={candidate.cin}
                        onClick={() => syncReviewPanel(candidate)}
                        className={`transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-[#eef1ff]/55 border-l-4 border-l-[#2832b1]"
                            : "hover:bg-[#f8f9fd]"
                        }`}
                      >
                        <div className="px-5 py-4 flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  candidate.verification_status === "Verified"
                                    ? "bg-emerald-600"
                                    : candidate.verification_status === "Rejected"
                                    ? "bg-rose-500"
                                    : "bg-[#e17942]"
                                }`}
                              />
                              <h3 className="text-sm font-extrabold text-[#0b132b] truncate">
                                {candidate.name}
                              </h3>
                              <span
                                className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 ${
                                  isStartup
                                    ? "bg-[#eef1ff] text-[#2832b1]"
                                    : "bg-slate-100 text-[#5a6a85]"
                                }`}
                              >
                                {candidate.entity_classification.replace(/_/g, " ")}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 text-[11px] font-mono text-[#5a6a85] mt-1 pl-4 flex-wrap">
                              <span className="text-[#2832b1] font-semibold">{candidate.cin}</span>
                              <span className="text-slate-300">·</span>
                              <span>{candidate.locality || "Bengaluru"}</span>
                              {candidate.actual_operating_office_address && (
                                <>
                                  <span className="text-slate-300">·</span>
                                  <span className="text-emerald-700 font-bold">OFFICE CONFIRMED</span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 border ${
                                candidate.verification_status === "Verified"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : candidate.verification_status === "Rejected"
                                  ? "bg-rose-50 text-rose-700 border-rose-200"
                                  : "bg-[#fff3ec] text-[#c45e28] border-[#e17942]/30"
                              }`}
                            >
                              {candidate.verification_status}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedCins((prev) => ({
                                  ...prev,
                                  [candidate.cin]: !prev[candidate.cin],
                                }));
                              }}
                              className="p-1 border border-[#e2e8f0] bg-white text-[#5a6a85] hover:text-[#2832b1] cursor-pointer"
                              title="Quick address preview"
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="px-5 pb-4 pt-2 ml-4 border-t border-dashed border-[#e2e8f0] grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]"
                          >
                            <div>
                              <span className="font-mono text-[9px] uppercase text-[#5a6a85] font-bold block">
                                Registered (MCA)
                              </span>
                              <p className="text-[#0b132b] mt-0.5 leading-snug">
                                {candidate.registered_address}
                              </p>
                            </div>
                            <div>
                              <span className="font-mono text-[9px] uppercase text-[#2832b1] font-bold block">
                                Operating Office
                              </span>
                              <p className="text-[#0b132b] mt-0.5 leading-snug">
                                {candidate.actual_operating_office_address || "Pending confirmation"}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Pagination */}
              {candidateData && candidateData.total > 0 && (
                <div className="px-5 py-3 border-t border-[#e2e8f0] bg-[#f8f9fd] flex items-center justify-between text-xs font-mono text-[#5a6a85]">
                  <span>
                    PG {candidateData.page}/{candidateData.total_pages} ({candidateData.total})
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={!candidateData.has_prev || candidatesLoading}
                      onClick={() => fetchCandidates(candidatePage - 1)}
                      className="px-2.5 py-1 border border-[#e2e8f0] bg-white hover:border-[#2832b1] disabled:opacity-40 text-[#0b132b] cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5 inline" /> PREV
                    </button>
                    <button
                      type="button"
                      disabled={!candidateData.has_next || candidatesLoading}
                      onClick={() => fetchCandidates(candidatePage + 1)}
                      className="px-2.5 py-1 border border-[#e2e8f0] bg-white hover:border-[#2832b1] disabled:opacity-40 text-[#0b132b] cursor-pointer"
                    >
                      NEXT <ChevronRight className="w-3.5 h-3.5 inline" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right (6 Cols): Contextual Evidence & Side-by-Side Office Comparison */}
            <aside className="lg:col-span-6 bg-[#f8f9fd]/40 flex flex-col">
              {selectedCandidate ? (
                <div className="p-6 space-y-5 flex-1">
                  {/* Candidate Masthead */}
                  <div className="pb-4 border-b border-[#e2e8f0]">
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-widest mb-1">
                      <span className="text-[#2832b1] font-bold">
                        EVIDENCE REVIEW // {selectedCandidate.cin}
                      </span>
                      <span className="text-emerald-700 font-bold">
                        MCA: {selectedCandidate.company_status}
                      </span>
                    </div>
                    <h2 className="text-xl font-black text-[#0b132b]">{selectedCandidate.name}</h2>
                    <p className="text-xs text-[#5a6a85] mt-0.5">{selectedCandidate.legal_name}</p>

                    <div className="mt-3 flex items-center gap-4 text-[11px] font-mono text-[#5a6a85] flex-wrap">
                      <span>SECTOR: <strong className="text-[#0b132b]">{selectedCandidate.industry || "Tech"}</strong></span>
                      <span>INC: <strong className="text-[#0b132b]">{selectedCandidate.registration_date || selectedCandidate.founded_year || "Unknown"}</strong></span>
                    </div>
                  </div>

                  {reviewSuccessMsg && (
                    <div className="p-3 border border-emerald-200 bg-emerald-50 text-xs text-emerald-800 font-semibold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{reviewSuccessMsg}</span>
                    </div>
                  )}
                  {reviewErrorMsg && (
                    <div className="p-3 border border-rose-200 bg-rose-50 text-xs text-rose-800 font-semibold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>{reviewErrorMsg}</span>
                    </div>
                  )}

                  {/* True Side-by-Side Registered vs Operating Office Comparison */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 border border-[#e2e8f0] bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#e2e8f0]">
                    <div className="p-3.5 space-y-1.5">
                      <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#c45e28]">
                        <MapPin className="w-3.5 h-3.5 text-[#e17942]" />
                        <span>Registered Office (MCA)</span>
                      </div>
                      <p className="text-[11px] text-[#0b132b] leading-relaxed min-h-[48px]">
                        {selectedCandidate.registered_address}
                      </p>
                      <div className="font-mono text-[10px] text-[#5a6a85] pt-1 border-t border-[#e8ecf4] flex justify-between">
                        <span>{selectedCandidate.locality}</span>
                        <span>PIN {selectedCandidate.postal_code}</span>
                      </div>
                    </div>

                    <div className="p-3.5 space-y-1.5 bg-[#eef1ff]/25">
                      <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#2832b1]">
                        <Building2 className="w-3.5 h-3.5 text-[#2832b1]" />
                        <span>Operating Office (Verified)</span>
                      </div>
                      <p className="text-[11px] text-[#0b132b] leading-relaxed min-h-[48px]">
                        {reviewOperatingAddress.trim() || (
                          <span className="text-slate-400 italic">
                            Unconfirmed — enter operating premises below if distinct from RoC filing.
                          </span>
                        )}
                      </p>
                      <div className="font-mono text-[10px] text-[#2832b1] font-semibold pt-1 border-t border-[#e8ecf4] flex justify-between">
                        <span>{reviewOperatingLocality || selectedCandidate.locality}</span>
                        <span>PIN {reviewOperatingPincode || selectedCandidate.postal_code}</span>
                      </div>
                    </div>
                  </div>

                  {/* Understated Auditor Decision Form */}
                  <form onSubmit={handleSaveVerification} className="space-y-4">
                    <div>
                      <span className="font-mono text-[10px] font-bold uppercase text-[#5a6a85] block mb-1.5">
                        Verification Decision *
                      </span>
                      <div className="grid grid-cols-3 border border-[#e2e8f0] bg-white divide-x divide-[#e2e8f0]">
                        {(["Needs Review", "Verified", "Rejected"] as CandidateVerificationStatus[]).map((st) => {
                          const active = reviewStatus === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setReviewStatus(st)}
                              className={`py-2 px-2 text-[11px] font-mono font-bold uppercase flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                                active
                                  ? st === "Verified"
                                    ? "bg-emerald-600 text-white"
                                    : st === "Rejected"
                                    ? "bg-rose-600 text-white"
                                    : "bg-[#e17942] text-white"
                                  : "text-[#5a6a85] hover:text-[#0b132b]"
                              }`}
                            >
                              {active && <Check className="w-3 h-3" />}
                              <span>{st}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="font-mono text-[10px] font-bold uppercase text-[#5a6a85] block">
                          Official Website
                        </label>
                        <div className="relative">
                          <Globe className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="url"
                            placeholder="https://company.com"
                            value={reviewWebsite}
                            onChange={(e) => setReviewWebsite(e.target.value)}
                            className="w-full border border-[#e2e8f0] bg-white pl-8 pr-2.5 py-2 text-xs text-[#0b132b] focus:border-[#2832b1] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="font-mono text-[10px] font-bold uppercase text-[#5a6a85] block">
                          Evidence Source URL
                        </label>
                        <div className="relative">
                          <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="url"
                            placeholder="LinkedIn, MCA filing..."
                            value={reviewEvidenceUrl}
                            onChange={(e) => setReviewEvidenceUrl(e.target.value)}
                            className="w-full border border-[#e2e8f0] bg-white pl-8 pr-2.5 py-2 text-xs text-[#0b132b] focus:border-[#2832b1] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="font-mono text-[10px] font-bold uppercase text-[#5a6a85] block">
                        Operating Office Address
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Physical Bengaluru workplace address..."
                        value={reviewOperatingAddress}
                        onChange={(e) => setReviewOperatingAddress(e.target.value)}
                        className="w-full border border-[#e2e8f0] bg-white p-2.5 text-xs text-[#0b132b] focus:border-[#2832b1] focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="font-mono text-[10px] font-bold uppercase text-[#5a6a85] block">
                          Operating Corridor
                        </label>
                        <input
                          type="text"
                          value={reviewOperatingLocality}
                          onChange={(e) => setReviewOperatingLocality(e.target.value)}
                          className="w-full border border-[#e2e8f0] bg-white px-2.5 py-1.5 text-xs text-[#0b132b] focus:border-[#2832b1] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-mono text-[10px] font-bold uppercase text-[#5a6a85] block">
                          Operating PIN
                        </label>
                        <input
                          type="text"
                          value={reviewOperatingPincode}
                          onChange={(e) => setReviewOperatingPincode(e.target.value)}
                          className="w-full border border-[#e2e8f0] bg-white px-2.5 py-1.5 text-xs font-mono text-[#0b132b] focus:border-[#2832b1] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="font-mono text-[10px] font-bold uppercase text-[#5a6a85] block">
                        Auditor Notes
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Verification rationale or rejection cause..."
                        value={reviewNotes}
                        onChange={(e) => setReviewNotes(e.target.value)}
                        className="w-full border border-[#e2e8f0] bg-white p-2.5 text-xs text-[#0b132b] focus:border-[#2832b1] focus:outline-none"
                      />
                    </div>

                    {(reviewStatus === "Verified" || selectedCandidate.verification_status === "Verified") && (
                      <div className="p-3.5 border border-emerald-200 bg-emerald-50 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-xs font-bold text-emerald-900">Ready for Production Map</div>
                          <div className="text-[11px] text-emerald-700">
                            Register this startup and premises into PostgreSQL.
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handlePromoteCandidate(selectedCandidate.cin)}
                          disabled={promotingCin === selectedCandidate.cin}
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          {promotingCin === selectedCandidate.cin ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          <span>Promote to DB</span>
                        </button>
                      </div>
                    )}

                    <div className="pt-2 flex justify-end">
                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="w-full sm:w-auto px-6 py-2.5 bg-[#2832b1] hover:bg-[#1b2282] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {submittingReview ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>Save Audit Decision</span>
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-[#5a6a85]">
                  <ShieldCheck className="w-8 h-8 text-slate-300 mb-2" />
                  <p className="text-xs font-mono uppercase">
                    Select any candidate record from the queue to review evidence
                  </p>
                </div>
              )}
            </aside>
          </section>
        </div>
      )}

      {/* ============================================================================== */}
      {/* TAB 2: Production Unverified Companies (Structured Directory List) */}
      {/* ============================================================================== */}
      {activeTab === "companies" && (
        <section className="bg-white border border-[#e2e8f0] divide-y divide-[#e8ecf4]">
          {unverifiedCompanies.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <CheckCircle2 className="h-7 w-7 text-emerald-600 mx-auto" />
              <p className="text-sm font-bold text-[#0b132b]">All Production Companies Verified</p>
              <p className="text-xs text-[#5a6a85]">100% of startup organizations in PostgreSQL are verified.</p>
            </div>
          ) : (
            unverifiedCompanies.map((c) => (
              <div key={c.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#f8f9fd]">
                <div>
                  <div className="text-sm font-extrabold text-[#0b132b]">{c.name}</div>
                  <div className="flex items-center gap-3 text-xs font-mono text-[#5a6a85] mt-1 flex-wrap">
                    <span>{c.industry || "Technology"}</span>
                    {(c.website || c.website_url) && (
                      <a
                        href={c.website || c.website_url || "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#2832b1] hover:underline inline-flex items-center gap-1"
                      >
                        <span>{c.website || c.website_url}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/admin/dashboard/companies/${c.id}/edit`}
                    className="px-3 py-1.5 border border-[#e2e8f0] text-xs font-bold text-[#0b132b] hover:border-[#2832b1]"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleVerifyCompany(c)}
                    disabled={processingId === c.id}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {processingId === c.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    <span>Approve</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* ============================================================================== */}
      {/* TAB 3: Unverified Jobs (Structured Editorial List) */}
      {/* ============================================================================== */}
      {activeTab === "unverified_jobs" && (
        <section className="bg-white border border-[#e2e8f0] divide-y divide-[#e8ecf4]">
          {unverifiedJobs.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <CheckCircle2 className="h-7 w-7 text-emerald-600 mx-auto" />
              <p className="text-sm font-bold text-[#0b132b]">All Active Jobs Have Verified Sources</p>
              <p className="text-xs text-[#5a6a85]">Every posting is backed by a verified career link.</p>
            </div>
          ) : (
            unverifiedJobs.map((j) => (
              <div key={j.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#f8f9fd]">
                <div>
                  <div className="text-sm font-extrabold text-[#0b132b]">{j.title}</div>
                  <div className="text-xs font-mono text-[#5a6a85] mt-1">
                    {j.company?.name || `Company #${j.company_id}`} · {j.employment_type?.replace(/_/g, " ")}
                  </div>
                </div>
                <Link
                  href={`/admin/dashboard/jobs/${j.id}/edit`}
                  className="px-3.5 py-1.5 border border-[#2832b1] text-[#2832b1] hover:bg-[#eef1ff] text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Attach Source URL</span>
                </Link>
              </div>
            ))
          )}
        </section>
      )}

      {/* ============================================================================== */}
      {/* TAB 4: Expired Jobs (Structured Editorial List) */}
      {/* ============================================================================== */}
      {activeTab === "expired_jobs" && (
        <section className="bg-white border border-[#e2e8f0] divide-y divide-[#e8ecf4]">
          {expiredJobs.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <CheckCircle2 className="h-7 w-7 text-emerald-600 mx-auto" />
              <p className="text-sm font-bold text-[#0b132b]">No Expired Job Postings</p>
              <p className="text-xs text-[#5a6a85]">All postings are within their active window.</p>
            </div>
          ) : (
            expiredJobs.map((j) => (
              <div key={j.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#f8f9fd]">
                <div>
                  <div className="text-sm font-extrabold text-[#0b132b]">{j.title}</div>
                  <div className="text-xs font-mono text-[#5a6a85] mt-1 flex items-center gap-2">
                    <span>{j.company?.name || `Company #${j.company_id}`}</span>
                    <span className="text-rose-600 font-bold">
                      EXP: {j.expires_at ? new Date(j.expires_at).toLocaleDateString() : "Expired"}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/admin/dashboard/jobs/${j.id}/edit`}
                    className="px-3 py-1.5 border border-[#e2e8f0] text-xs font-bold text-[#0b132b] hover:border-[#2832b1]"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleReactivateJob(j)}
                    disabled={processingId === j.id}
                    className="px-3.5 py-1.5 bg-[#2832b1] hover:bg-[#1b2282] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {processingId === j.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    <span>Reactivate</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      )}
    </div>
  );
}
