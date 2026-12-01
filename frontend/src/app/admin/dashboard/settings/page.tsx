"use client";

import React, { useState } from "react";
import {
  KeyRound,
  Lock,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  RefreshCw,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { useAdminAuth } from "@/lib/admin-auth";
import { adminChangePassword } from "@/lib/admin-api";

const SECURITY_POLICIES = [
  {
    id: "POL-01",
    title: "HttpOnly Session Cookies",
    status: "ENFORCED",
    detail:
      "JWT authentication tokens are stored strictly in HttpOnly cookies, preventing client-side JavaScript or XSS access.",
  },
  {
    id: "POL-02",
    title: "Double-Submit Anti-CSRF Guard",
    status: "ENFORCED",
    detail:
      "Every state-mutating request (POST, PUT, PATCH, DELETE) validates paired X-CSRF-Token headers against cookie signatures.",
  },
  {
    id: "POL-03",
    title: "Brute-Force Rate Limiting",
    status: "ACTIVE",
    detail:
      "Automatic temporary IP/session lockout engages after 5 consecutive failed administrator authentication attempts.",
  },
  {
    id: "POL-04",
    title: "Token Version Session Revocation",
    status: "SYNCHRONIZED",
    detail:
      "Password rotation increments database token_version, immediately invalidating all previously issued sessions across devices.",
  },
];

export default function AdminSettingsPage() {
  const { admin, refreshProfile } = useAdminAuth();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [expandedPolicy, setExpandedPolicy] = useState<string | null>("POL-01");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    try {
      setSaving(true);
      const res = await adminChangePassword(currentPassword, newPassword);
      setSuccess(
        `${res.message || "Password updated successfully."} Token version incremented; prior sessions revoked.`
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      refreshProfile();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update administrator credentials");
    } finally {
      setSaving(false);
    }
  };

  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;
  const isMinLength = newPassword.length >= 6;
  const strengthScore =
    (newPassword.length >= 6 ? 1 : 0) +
    (newPassword.length >= 10 ? 1 : 0) +
    (/[A-Z]/.test(newPassword) && /[0-9]/.test(newPassword) ? 1 : 0) +
    (/[^A-Za-z0-9]/.test(newPassword) ? 1 : 0);

  return (
    <div className="max-w-6xl space-y-8 pb-16">
      {/* 1. Minimal Editorial Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#e2e8f0] pb-6">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-[#5a6a85] mb-1.5">
            <span className="text-[#2832b1] font-bold">07 // GOVERNANCE &amp; SECURITY</span>
            <span className="text-slate-300">·</span>
            <span>SINGLE SUPER ADMIN MODEL</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#0b132b]">
            Security &amp; Credentials
          </h1>
          <p className="text-xs sm:text-sm text-[#5a6a85] mt-1 max-w-2xl">
            Inspect active perimeter security controls, verify operator session state, and rotate super administrator credentials.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-[#e2e8f0] font-mono text-[11px] font-bold text-emerald-700 self-start sm:self-auto">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>SESSION VERIFIED</span>
        </div>
      </section>

      {/* 2. Card-Free Architectural 2-Column Security Workspace */}
      <section className="bg-white border border-[#e2e8f0] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#e2e8f0]">
        {/* Left (5 Cols): Identity Ledger & Expandable Security Policies */}
        <div className="lg:col-span-5 flex flex-col divide-y divide-[#e2e8f0]">
          {/* Super Admin Spec Table */}
          <div className="p-6 space-y-4">
            <h2 className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2832b1]">
              Super Admin Account Specification
            </h2>

            <div className="divide-y divide-[#e8ecf4] border-y border-[#e8ecf4] text-xs">
              <div className="py-3 flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase text-[#5a6a85]">Username</span>
                <span className="font-mono font-black text-sm text-[#0b132b]">
                  {admin?.username || "admin"}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase text-[#5a6a85]">Account Status</span>
                <span className="font-mono font-bold text-emerald-700">
                  {admin?.is_active !== false ? "ACTIVE & PROTECTED" : "INACTIVE"}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="font-mono text-[11px] uppercase text-[#5a6a85] shrink-0">Last Login</span>
                <span className="font-mono text-[11px] text-[#0b132b] text-right">
                  {admin?.last_login_at
                    ? new Date(admin.last_login_at).toLocaleString()
                    : "Active current session"}
                </span>
              </div>
            </div>
          </div>

          {/* Expandable Security Policy Ledger */}
          <div className="p-6 space-y-3 bg-[#f8f9fd]/40 flex-1">
            <h2 className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#5a6a85]">
              Active Security Protections
            </h2>

            <div className="divide-y divide-[#e2e8f0] border-t border-b border-[#e2e8f0]">
              {SECURITY_POLICIES.map((pol) => {
                const open = expandedPolicy === pol.id;
                return (
                  <div key={pol.id}>
                    <button
                      type="button"
                      onClick={() => setExpandedPolicy(open ? null : pol.id)}
                      className="w-full py-3 flex items-center justify-between gap-2 text-left cursor-pointer group"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-[10px] text-[#2832b1] font-bold">
                          {pol.id}
                        </span>
                        <span className="text-xs font-bold text-[#0b132b] group-hover:text-[#2832b1] truncate">
                          {pol.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[9px] font-bold text-emerald-700 uppercase">
                          {pol.status}
                        </span>
                        {open ? (
                          <ChevronDown className="w-3.5 h-3.5 text-[#5a6a85]" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-[#5a6a85]" />
                        )}
                      </div>
                    </button>
                    {open && (
                      <p className="pb-3 text-[11px] text-[#5a6a85] leading-relaxed">
                        {pol.detail}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right (7 Cols): Credential Rotation Terminal */}
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
          <form onSubmit={handlePasswordSubmit} className="space-y-6 max-w-lg">
            <div className="pb-4 border-b border-[#e8ecf4]">
              <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#e17942] mb-1">
                CREDENTIAL ROTATION
              </div>
              <h2 className="text-xl font-black text-[#0b132b]">Update Super Admin Password</h2>
              <p className="text-xs text-[#5a6a85] mt-1">
                Updating your password increments <code className="font-mono text-[#2832b1]">token_version</code> and revokes all other open sessions.
              </p>
            </div>

            {error && (
              <div className="p-3.5 border border-rose-200 bg-rose-50 text-xs text-rose-700 flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 text-rose-500 mt-0.5 shrink-0" />
                <span className="font-medium">{error}</span>
              </div>
            )}

            {success && (
              <div className="p-3.5 border border-emerald-200 bg-emerald-50 text-xs text-emerald-800 flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                <span className="font-semibold">{success}</span>
              </div>
            )}

            <div className="space-y-5">
              {/* Current Password */}
              <div className="space-y-1.5">
                <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#5a6a85] block">
                  Current Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#2832b1] absolute left-0 top-1/2 -translate-y-1/2" />
                  <input
                    type={showCurrent ? "text" : "password"}
                    required
                    placeholder="Enter existing password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full bg-transparent border-b-2 border-[#e2e8f0] focus:border-[#2832b1] pl-7 pr-9 py-2.5 text-sm text-[#0b132b] placeholder-slate-400 focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent(!showCurrent)}
                    className="absolute right-0 top-1/2 -translate-y-1/2 text-[#5a6a85] hover:text-[#0b132b] p-1 cursor-pointer"
                  >
                    {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div className="space-y-2">
                <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#5a6a85] block">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#2832b1] absolute left-0 top-1/2 -translate-y-1/2" />
                  <input
                    type={showNew ? "text" : "password"}
                    required
                    minLength={6}
                    placeholder="Minimum 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-transparent border-b-2 border-[#e2e8f0] focus:border-[#2832b1] pl-7 pr-9 py-2.5 text-sm text-[#0b132b] placeholder-slate-400 focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute right-0 top-1/2 -translate-y-1/2 text-[#5a6a85] hover:text-[#0b132b] p-1 cursor-pointer"
                  >
                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {newPassword && (
                  <div className="space-y-1.5 pt-1">
                    <div className="grid grid-cols-4 gap-1 h-1">
                      {[1, 2, 3, 4].map((lvl) => (
                        <div
                          key={lvl}
                          className={`h-full transition-colors ${
                            strengthScore >= lvl
                              ? strengthScore >= 3
                                ? "bg-emerald-600"
                                : "bg-[#e17942]"
                              : "bg-slate-200"
                          }`}
                        />
                      ))}
                    </div>
                    <div className="font-mono text-[10px] flex items-center justify-between text-[#5a6a85]">
                      <span className={isMinLength ? "text-emerald-700 font-bold" : "text-[#c45e28]"}>
                        {isMinLength ? "✓ MIN LENGTH MET (6+)" : "MINIMUM 6 CHARACTERS REQUIRED"}
                      </span>
                      <span>{newPassword.length} CHARS</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#5a6a85] block">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#2832b1] absolute left-0 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirm ? "text" : "password"}
                    required
                    minLength={6}
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-transparent border-b-2 border-[#e2e8f0] focus:border-[#2832b1] pl-7 pr-9 py-2.5 text-sm text-[#0b132b] placeholder-slate-400 focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-0 top-1/2 -translate-y-1/2 text-[#5a6a85] hover:text-[#0b132b] p-1 cursor-pointer"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {confirmPassword && (
                  <div
                    className={`font-mono text-[10px] font-bold pt-1 ${
                      passwordsMatch ? "text-emerald-700" : "text-rose-600"
                    }`}
                  >
                    {passwordsMatch ? "✓ CREDENTIALS MATCH" : "✕ PASSWORDS DO NOT MATCH"}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 bg-[#2832b1] hover:bg-[#1b2282] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                {saving ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <KeyRound className="w-4 h-4" />
                )}
                <span>Rotate Administrator Password</span>
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
