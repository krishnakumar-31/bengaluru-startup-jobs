"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  AlertCircle,
  Loader2,
  MapPin,
  Briefcase,
  Plus,
  ExternalLink,
  Building2,
  Globe,
  CheckCircle2,
} from "lucide-react";
import { adminGetCompany, adminUpdateCompany } from "@/lib/admin-api";
import { CompanyResponse } from "@/types/api";

export default function EditCompanyPage() {
  const router = useRouter();
  const params = useParams();
  const companyId = params?.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [companyData, setCompanyData] = useState<CompanyResponse | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [cin, setCin] = useState("");
  const [industry, setIndustry] = useState("FinTech");
  const [website, setWebsite] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [companySize, setCompanySize] = useState("51-200");
  const [foundedYear, setFoundedYear] = useState<number | "">("");
  const [description, setDescription] = useState("");
  const [isVerified, setIsVerified] = useState(true);

  useEffect(() => {
    if (!companyId) return;

    let mounted = true;
    async function loadCompany() {
      try {
        setLoading(true);
        setError(null);
        const data: CompanyResponse = await adminGetCompany(companyId);
        if (!mounted) return;

        setCompanyData(data);
        setName(data.name || "");
        setSlug(data.slug || "");
        setCin(data.cin || "");
        setIndustry(data.industry || "FinTech");
        setWebsite(data.website || data.website_url || "");
        setEmail(data.email || "");
        setPhone(data.phone || "");
        setLogoUrl(data.logo_url || "");
        setCompanySize(data.company_size || "51-200");
        setFoundedYear(data.founded_year || "");
        setDescription(data.description || "");
        setIsVerified(Boolean(data.is_verified));
      } catch (err: unknown) {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : "Failed to load company details");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadCompany();
    return () => {
      mounted = false;
    };
  }, [companyId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Company name is required.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await adminUpdateCompany(companyId, {
        name: name.trim(),
        slug: slug.trim() || undefined,
        cin: cin.trim() || undefined,
        industry: industry || undefined,
        website: website.trim() || undefined,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        logo_url: logoUrl.trim() || undefined,
        company_size: companySize || undefined,
        founded_year: foundedYear ? Number(foundedYear) : undefined,
        description: description.trim() || undefined,
        is_verified: isVerified,
      });

      router.push("/admin/dashboard/companies");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update company");
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] space-y-3">
        <Loader2 className="h-7 w-7 text-[#2832b1] animate-spin" />
        <p className="text-xs text-[#5a6a85] font-mono">LOADING COMPANY PROFILE...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6 font-sans">
      {/* Header */}
      <div>
        <Link
          href="/admin/dashboard/companies"
          className="inline-flex items-center gap-1.5 text-xs text-[#5a6a85] hover:text-[#2832b1] transition mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Startup Directory</span>
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#eef1ff] text-[#2832b1] border border-[#2832b1]/20 flex items-center justify-center font-bold">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-[#0b132b]">{name || "Edit Startup"}</h1>
              {isVerified ? (
                <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  VERIFIED
                </span>
              ) : (
                <span className="text-[10px] font-mono font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                  AUDIT PENDING
                </span>
              )}
            </div>
            <p className="text-xs text-[#5a6a85] mt-0.5">
              Update corporate metadata, tech sector, contact endpoints, and verification status.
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
        {/* Section 1: Identity & Legal */}
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0b132b] font-mono">
              [01] Identity &amp; Corporate Metadata
            </h3>
            <span className="text-[10px] font-mono text-[#2832b1] bg-[#eef1ff] px-2 py-0.5 rounded font-semibold">
              ID: {companyId}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Company Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">URL Slug *</label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] font-mono focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">MCA CIN (Corporate Identity Number)</label>
              <input
                type="text"
                value={cin}
                onChange={(e) => setCin(e.target.value)}
                placeholder="U72900KA2020PTC123456"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] font-mono focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Industry Sector</label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              >
                <option value="FinTech">FinTech</option>
                <option value="Developer Tools">Developer Tools</option>
                <option value="AI / ML">AI / ML</option>
                <option value="Enterprise SaaS">Enterprise SaaS</option>
                <option value="E-Commerce">E-Commerce</option>
                <option value="HealthTech">HealthTech</option>
                <option value="EdTech">EdTech</option>
                <option value="CleanTech">CleanTech</option>
                <option value="Gaming">Gaming</option>
                <option value="Hardware / IoT">Hardware / IoT</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Contact & Web Presence */}
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0b132b] font-mono">
              [02] Web Presence &amp; Operational Scale
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Official Website URL</label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://company.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Company Logo Image URL</label>
              <input
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://example.com/logo.png"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Recruitment Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="careers@company.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Contact Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 80 1234 5678"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Incorporation / Founded Year</label>
              <input
                type="number"
                value={foundedYear}
                onChange={(e) => setFoundedYear(e.target.value ? Number(e.target.value) : "")}
                min="1990"
                max={new Date().getFullYear()}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Team Scale</label>
              <select
                value={companySize}
                onChange={(e) => setCompanySize(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              >
                <option value="1-10">1-10 Employees (Seed / Stealth)</option>
                <option value="11-50">11-50 Employees (Early Stage)</option>
                <option value="51-200">51-200 Employees (Growth / Series A-B)</option>
                <option value="201-500">201-500 Employees (Scaleup / Series C+)</option>
                <option value="501-1000">501-1000 Employees (Late Stage / Pre-IPO)</option>
                <option value="1000+">1000+ Employees (Enterprise / Unicorn)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 3: Description */}
        <div className="space-y-1.5 text-xs">
          <label className="font-semibold text-[#0b132b]">Startup Dossier Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
          />
        </div>

        {/* Verification Checkbox */}
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-[#0b132b]">Verified Corporate Entity</div>
            <div className="text-[11px] text-[#5a6a85]">
              When enabled, this startup is visible on the interactive public map and job search filters.
            </div>
          </div>
          <input
            type="checkbox"
            checked={isVerified}
            onChange={(e) => setIsVerified(e.target.checked)}
            className="w-4 h-4 rounded text-[#2832b1] focus:ring-[#2832b1] cursor-pointer"
          />
        </div>

        {/* Submit Actions */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <Link
            href="/admin/dashboard/companies"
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
            <span>{saving ? "Saving Changes..." : "Save Company Record"}</span>
          </button>
        </div>
      </form>

      {/* Linked Offices & Jobs Sections */}
      {companyData && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          {/* Linked Offices */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#e17942]" />
                <h3 className="text-xs font-bold text-[#0b132b] font-mono uppercase tracking-wider">
                  Associated Premises ({companyData.offices?.length || 0})
                </h3>
              </div>
              <Link
                href="/admin/dashboard/offices"
                className="text-[11px] font-semibold text-[#2832b1] hover:underline"
              >
                + Add Office
              </Link>
            </div>
            {companyData.offices && companyData.offices.length > 0 ? (
              <div className="space-y-2 text-xs">
                {companyData.offices.map((off) => (
                  <div key={off.id} className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/50 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-[#0b132b]">{off.name || `${companyData.name} Office`}</span>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">{off.locality}, {off.city}</div>
                    </div>
                    {off.is_headquarters && (
                      <span className="text-[9px] font-mono text-[#2832b1] bg-[#eef1ff] px-2 py-0.5 rounded font-bold">
                        HQ
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No premises registered for this startup.</p>
            )}
          </div>

          {/* Linked Jobs */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#2832b1]" />
                <h3 className="text-xs font-bold text-[#0b132b] font-mono uppercase tracking-wider">
                  Active Vacancies ({companyData.jobs?.length || 0})
                </h3>
              </div>
              <Link
                href="/admin/dashboard/jobs/new"
                className="text-[11px] font-semibold text-[#2832b1] hover:underline"
              >
                + Post Job
              </Link>
            </div>
            {companyData.jobs && companyData.jobs.length > 0 ? (
              <div className="space-y-2 text-xs">
                {companyData.jobs.map((j) => (
                  <div key={j.id} className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/50 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-[#0b132b]">{j.title}</span>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">{j.employment_type} · {j.status}</div>
                    </div>
                    <Link
                      href={`/admin/dashboard/jobs/${j.id}/edit`}
                      className="text-xs font-semibold text-[#2832b1] hover:underline"
                    >
                      Edit →
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No vacancies posted for this startup.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
