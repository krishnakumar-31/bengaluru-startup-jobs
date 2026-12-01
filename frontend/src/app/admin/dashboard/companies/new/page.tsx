"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, AlertCircle, Building2, Globe, Sparkles, CheckCircle2 } from "lucide-react";
import { adminCreateCompany } from "@/lib/admin-api";
import { slugify } from "@/lib/api-serializers";

export default function NewCompanyPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [cin, setCin] = useState("");
  const [industry, setIndustry] = useState("FinTech");
  const [website, setWebsite] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [companySize, setCompanySize] = useState("51-200");
  const [foundedYear, setFoundedYear] = useState<number | "">(2020);
  const [description, setDescription] = useState("");
  const [isVerified, setIsVerified] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setName(val);
    if (!slug || slug === slugify(name)) {
      setSlug(slugify(val));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Startup name is required.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await adminCreateCompany({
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
      setError(err instanceof Error ? err.message : "Failed to register company");
      setLoading(false);
    }
  };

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
            <h1 className="text-2xl font-bold tracking-tight text-[#0b132b]">
              Register New Startup Profile
            </h1>
            <p className="text-xs text-[#5a6a85] mt-0.5">
              Add a verified technology startup or enterprise to the Bengaluru Tech Map directory.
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

      {/* Form Container */}
      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
        {/* Section 1: Basic Identity */}
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0b132b] font-mono">
              [01] Identity &amp; Corporate Metadata
            </h3>
            <span className="text-[10px] font-mono text-[#2832b1] bg-[#eef1ff] px-2 py-0.5 rounded font-semibold">
              REQUIRED
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {/* Name */}
            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Startup Legal / Trading Name *</label>
              <input
                type="text"
                value={name}
                onChange={handleNameChange}
                placeholder="e.g. Zerodha, Postman, Swiggy"
                required
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            {/* Slug */}
            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">URL Slug *</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="zerodha"
                required
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] font-mono focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            {/* CIN */}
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

            {/* Industry */}
            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Primary Industry Sector</label>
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
            {/* Website */}
            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Official Website URL</label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://zerodha.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            {/* Logo URL */}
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

            {/* Email */}
            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Public / Recruitment Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="careers@zerodha.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            {/* Phone */}
            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Official Contact Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 80 1234 5678"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            {/* Founded Year */}
            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Incorporation / Founded Year</label>
              <input
                type="number"
                value={foundedYear}
                onChange={(e) => setFoundedYear(e.target.value ? Number(e.target.value) : "")}
                placeholder="2015"
                min="1990"
                max={new Date().getFullYear()}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
              />
            </div>

            {/* Company Size */}
            <div className="space-y-1.5">
              <label className="font-semibold text-[#0b132b]">Estimated Team Size</label>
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

        {/* Section 3: Overview Description */}
        <div className="space-y-1.5 text-xs">
          <label className="font-semibold text-[#0b132b]">Startup Dossier Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            placeholder="Brief overview of product offerings, engineering philosophy, and market presence in Bengaluru..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs text-[#0b132b] focus:bg-white focus:border-[#2832b1] focus:outline-none"
          />
        </div>

        {/* Verification Checkbox */}
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-[#0b132b]">Mark as Verified Entity Immediately</div>
            <div className="text-[11px] text-[#5a6a85]">
              Verified companies immediately appear on public Bengaluru cluster maps and vacancy filters.
            </div>
          </div>
          <input
            type="checkbox"
            checked={isVerified}
            onChange={(e) => setIsVerified(e.target.checked)}
            className="w-4 h-4 rounded text-[#2832b1] focus:ring-[#2832b1] cursor-pointer"
          />
        </div>

        {/* Submit Bar */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <Link
            href="/admin/dashboard/companies"
            className="px-4 py-2 text-xs font-semibold text-[#5a6a85] hover:text-[#0b132b] rounded-xl hover:bg-slate-100 transition"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 bg-[#2832b1] hover:bg-[#1b2282] text-white text-xs font-semibold rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{loading ? "Registering..." : "Commit Startup Record"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
