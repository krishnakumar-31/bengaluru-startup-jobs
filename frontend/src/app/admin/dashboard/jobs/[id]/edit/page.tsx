"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  AlertCircle,
  Loader2,
  Briefcase,
  Building2,
  MapPin,
  ExternalLink,
} from "lucide-react";
import {
  adminGetJob,
  adminUpdateJob,
  adminGetCompanies,
  adminGetOffices,
} from "@/lib/admin-api";
import { ApiCompany, OfficeResponse } from "@/types/api";

export default function EditJobPage() {
  const router = useRouter();
  const params = useParams();
  const jobId = params?.id as string;

  const [companies, setCompanies] = useState<ApiCompany[]>([]);
  const [offices, setOffices] = useState<(OfficeResponse & { company_name?: string | null })[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [companyId, setCompanyId] = useState<number | "">("");
  const [officeId, setOfficeId] = useState<number | "">("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [employmentType, setEmploymentType] = useState("full-time");
  const [workMode, setWorkMode] = useState("in-office");
  const [vacancies, setVacancies] = useState<number | "">(1);
  const [experienceLevel, setExperienceLevel] = useState("mid");
  const [experienceMin, setExperienceMin] = useState<number | "">("");
  const [experienceMax, setExperienceMax] = useState<number | "">("");
  const [salaryMin, setSalaryMin] = useState<number | "">("");
  const [salaryMax, setSalaryMax] = useState<number | "">("");
  const [currency, setCurrency] = useState("INR");
  const [skillsRaw, setSkillsRaw] = useState("");
  const [applicationUrl, setApplicationUrl] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("active");

  useEffect(() => {
    if (!jobId) return;

    let mounted = true;
    async function loadAll() {
      try {
        setLoading(true);
        setError(null);

        const [jobData, compRes, offRes] = await Promise.all([
          adminGetJob(jobId),
          adminGetCompanies({ limit: 100 }),
          adminGetOffices({ limit: 100 }),
        ]);

        if (!mounted) return;

        setCompanies(compRes.items);
        setOffices(offRes.items);

        setCompanyId(jobData.company_id);
        setOfficeId(jobData.office_id || "");
        setTitle(jobData.title || "");
        setSlug(jobData.slug || "");
        setEmploymentType(jobData.employment_type || "full-time");
        setWorkMode(jobData.work_mode || "in-office");
        setVacancies(jobData.vacancies || 1);
        setExperienceLevel(jobData.experience_level || "mid");
        setExperienceMin(jobData.experience_min ?? "");
        setExperienceMax(jobData.experience_max ?? "");
        setSalaryMin(jobData.salary_min ?? "");
        setSalaryMax(jobData.salary_max ?? "");
        setCurrency(jobData.currency || "INR");
        setSkillsRaw((jobData.skills || []).join(", "));
        setApplicationUrl(jobData.application_url || "");
        setSourceUrl(jobData.job_source_url || "");
        setDescription(jobData.description || "");
        setStatus(jobData.status || "active");
      } catch (err: unknown) {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : "Failed to load job details");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadAll();
    return () => {
      mounted = false;
    };
  }, [jobId]);

  const availableOffices = companyId
    ? offices.filter((off) => off.company_id === Number(companyId))
    : offices;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!companyId) {
      setError("Please select a hiring company.");
      return;
    }
    if (!title.trim()) {
      setError("Job title is required.");
      return;
    }

    setSaving(true);
    setError(null);

    const skills = skillsRaw
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    try {
      await adminUpdateJob(jobId, {
        company_id: Number(companyId),
        office_id: officeId ? Number(officeId) : undefined,
        title: title.trim(),
        slug: slug.trim() || undefined,
        employment_type: employmentType,
        work_mode: workMode,
        vacancies: vacancies ? Number(vacancies) : 1,
        experience_level: experienceLevel,
        experience_min: experienceMin ? Number(experienceMin) : undefined,
        experience_max: experienceMax ? Number(experienceMax) : undefined,
        salary_min: salaryMin ? Number(salaryMin) : undefined,
        salary_max: salaryMax ? Number(salaryMax) : undefined,
        currency,
        skills,
        application_url: applicationUrl.trim() || undefined,
        source_url: sourceUrl.trim() || undefined,
        description: description.trim() || undefined,
        status,
      });

      router.push("/admin/dashboard/jobs");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update job vacancy");
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] space-y-3">
        <Loader2 className="h-7 w-7 text-[#2832b1] animate-spin" />
        <p className="text-xs text-[#5a6a85] font-mono">LOADING OPPORTUNITY DOSSIER...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6 font-sans">
      {/* Header */}
      <div>
        <Link
          href="/admin/dashboard/jobs"
          className="inline-flex items-center gap-1.5 text-xs text-[#5a6a85] hover:text-[#2832b1] transition mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Opportunities</span>
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#eef1ff] text-[#2832b1] border border-[#2832b1]/20 flex items-center justify-center font-bold">
            <Briefcase className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-[#0b132b]">{title || "Edit Opportunity"}</h1>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                status === "active"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : status === "closed"
                  ? "bg-slate-100 text-slate-700 border-slate-200"
                  : "bg-rose-50 text-rose-700 border-rose-200"
              }`}>
                {status.toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-[#5a6a85] mt-0.5">
              Update role specifications, required skills stack, compensation, and active status.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/80 text-xs text-rose-700 flex items-start gap-2.5">
          <AlertCircle className="h-4 w-4 text-rose-500 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
        {/* Section 1: Role Identity & Association */}
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0b132b] font-mono">
              [01] Role Identity &amp; Corporate Association
            </h3>
            <span className="text-[10px] font-mono text-[#2832b1] bg-[#eef1ff] px-2 py-0.5 rounded font-semibold">
              ID: {jobId}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Hiring Startup / Company *</label>
              <select
                value={companyId}
                onChange={(e) => {
                  setCompanyId(Number(e.target.value));
                  setOfficeId("");
                }}
                required
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] font-medium focus:bg-white focus:border-[#2832b1] focus:outline-none"
              >
                <option value="">Select a company...</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.industry || "Tech"})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Office Premises / Locality</label>
              <select
                value={officeId}
                onChange={(e) => setOfficeId(e.target.value ? Number(e.target.value) : "")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              >
                <option value="">Default Bengaluru HQ (or unassigned)</option>
                {availableOffices.map((off) => (
                  <option key={off.id} value={off.id}>
                    {off.name || "Bengaluru Premises"} ({off.locality || "Bengaluru"})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="font-semibold text-[#0b132b]">Job Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="font-semibold text-[#0b132b]">Job URL Slug</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] font-mono focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Work Parameters & Experience */}
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0b132b] font-mono">
              [02] Work Parameters &amp; Experience
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Engagement Type</label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              >
                <option value="full-time">Full-Time Permanent</option>
                <option value="part-time">Part-Time</option>
                <option value="contract">Contractor / Consultant</option>
                <option value="internship">Internship</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Work Location Mode</label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              >
                <option value="in-office">In-Office (Bengaluru Hub)</option>
                <option value="hybrid">Hybrid (Corridor Hub)</option>
                <option value="remote">Fully Remote</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Seniority Tier</label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              >
                <option value="entry">Entry Level / Graduate</option>
                <option value="mid">Mid Level</option>
                <option value="senior">Senior Staff</option>
                <option value="lead">Principal / Lead / Executive</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Min Experience (Years)</label>
              <input
                type="number"
                min="0"
                max="30"
                value={experienceMin}
                onChange={(e) => setExperienceMin(e.target.value ? Number(e.target.value) : "")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Max Experience (Years)</label>
              <input
                type="number"
                min="0"
                max="30"
                value={experienceMax}
                onChange={(e) => setExperienceMax(e.target.value ? Number(e.target.value) : "")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Open Positions</label>
              <input
                type="number"
                min="1"
                max="100"
                value={vacancies}
                onChange={(e) => setVacancies(e.target.value ? Number(e.target.value) : 1)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Compensation */}
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0b132b] font-mono">
              [03] Annual Compensation Package (INR)
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Minimum Annual CTC</label>
              <input
                type="number"
                step="50000"
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value ? Number(e.target.value) : "")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] font-mono focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Maximum Annual CTC</label>
              <input
                type="number"
                step="50000"
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value ? Number(e.target.value) : "")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] font-mono focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] font-mono focus:bg-white focus:border-[#2832b1] focus:outline-none"
              >
                <option value="INR">INR (₹ Indian Rupee)</option>
                <option value="USD">USD ($ US Dollar)</option>
                <option value="EUR">EUR (€ Euro)</option>
                <option value="GBP">GBP (£ British Pound)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 4: Skills & URLs */}
        <div className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-[#0b132b]">Required Skills (Comma separated)</label>
            <input
              type="text"
              value={skillsRaw}
              onChange={(e) => setSkillsRaw(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Application / ATS Link</label>
              <input
                type="url"
                value={applicationUrl}
                onChange={(e) => setApplicationUrl(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Source / Reference URL</label>
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-[#0b132b]">Full Role Description</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-semibold text-[#0b132b]">Listing Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
            >
              <option value="active">Active (Visible on public map)</option>
              <option value="closed">Closed / Archived</option>
              <option value="expired">Expired</option>
            </select>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <Link
            href="/admin/dashboard/jobs"
            className="px-4 py-2 text-xs font-semibold text-[#5a6a85] hover:text-[#0b132b] rounded-xl hover:bg-slate-100 transition"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 bg-[#2832b1] hover:bg-[#1b2282] text-white text-xs font-semibold rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Saving Changes..." : "Commit Job Updates"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
