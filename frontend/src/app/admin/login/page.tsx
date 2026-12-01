"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Shield, Lock, User, ArrowRight, AlertCircle, Eye, EyeOff, Loader2, CheckCircle2 } from "lucide-react";
import { useAdminAuth } from "@/lib/admin-auth";

export default function AdminLoginPage() {
  const { login, admin, isLoading } = useAdminAuth();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("expired")) {
        setError("Your administrator session has expired. Please sign in again.");
      }
    }
  }, []);

  if (admin && !isLoading) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center bg-[#f8f9fd] px-4 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#eef1ff] border border-[#2832b1]/20 flex items-center justify-center text-[#2832b1] mb-4 shadow-sm animate-pulse">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
        <p className="text-sm font-semibold text-[#0b132b]">Authorized Session Active</p>
        <p className="text-xs text-[#5a6a85] mt-1">Redirecting to Prabisha Tech Hub Command Center...</p>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError("Please enter both administrator username and password.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await login(username.trim(), password);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Invalid administrator credentials";
      setError(msg);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#f8f9fd] text-[#0b132b] font-sans relative selection:bg-[#2832b1]/10 selection:text-[#2832b1]">
      {/* Precision Micro-Grid & Structural Lines */}
      <div className="absolute inset-0 pointer-events-none opacity-40" style={{
        backgroundImage: "linear-gradient(to right, rgba(40,50,177,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(40,50,177,0.04) 1px, transparent 1px)",
        backgroundSize: "40px 40px"
      }} />

      {/* Top Utility Header */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative h-9 w-32 sm:w-40">
            <Image
              src="/prabisha-logo.png"
              alt="Prabisha Consulting"
              fill
              className="object-contain object-left"
              priority
            />
          </div>
          <span className="hidden sm:inline-block h-4 w-px bg-slate-200" />
          <span className="hidden sm:inline-block text-[11px] font-mono tracking-wider text-[#5a6a85] uppercase">
            Tech Hub · BLR Map
          </span>
        </div>
        <Link
          href="/"
          className="text-xs font-medium text-[#5a6a85] hover:text-[#2832b1] transition-colors flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200/80 hover:border-[#2832b1]/30 bg-white/70 backdrop-blur-sm"
        >
          <span>Explore Public Portal</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </header>

      {/* Main Login Card */}
      <main className="relative z-10 w-full max-w-md mx-auto px-6 py-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_10px_30px_-5px_rgba(40,50,177,0.06),0_4px_10px_-2px_rgba(11,19,43,0.03)] p-8 sm:p-10 relative overflow-hidden">
          {/* Subtle Top Brand Accent Bar */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#2832b1] via-[#3b82f6] to-[#e17942]" />

          {/* Heading */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#2832b1] font-semibold bg-[#eef1ff] px-2.5 py-0.5 rounded-full border border-[#2832b1]/15">
                Administrative Gateway
              </span>
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0b132b]">
              Sign in to Control Plane
            </h1>
            <p className="text-xs text-[#5a6a85] mt-1.5 leading-relaxed">
              Authenticate to manage startups, job vacancies, geographical offices, and verification queues.
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50/80 p-3.5 text-xs text-rose-700 flex items-start gap-2.5 animate-in fade-in-50 duration-200">
              <AlertCircle className="h-4 w-4 text-rose-500 mt-0.5 shrink-0" />
              <div className="leading-relaxed">
                <span className="font-semibold block">Authentication Error</span>
                <span>{error}</span>
              </div>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#0b132b] flex items-center justify-between">
                <span>Administrator Identifier</span>
                <span className="text-[10px] font-mono text-[#5a6a85]">admin_user</span>
              </label>
              <div className="relative flex items-center">
                <User className="absolute left-3.5 h-4 w-4 text-[#5a6a85] pointer-events-none" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  required
                  autoComplete="username"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3.5 text-sm text-[#0b132b] placeholder-slate-400 focus:bg-white focus:border-[#2832b1] focus:outline-none focus:ring-2 focus:ring-[#2832b1]/10 transition-all font-mono"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#0b132b]">
                  Secret Key
                </label>
                <span className="text-[10px] font-mono text-[#5a6a85]">bcrypt-protected</span>
              </div>
              <div className="relative flex items-center">
                <Lock className="absolute left-3.5 h-4 w-4 text-[#5a6a85] pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-10 text-sm text-[#0b132b] placeholder-slate-400 focus:bg-white focus:border-[#2832b1] focus:outline-none focus:ring-2 focus:ring-[#2832b1]/10 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 text-[#5a6a85] hover:text-[#0b132b] transition-colors p-1"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Submit CTA */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 flex items-center justify-center gap-2 rounded-xl bg-[#2832b1] hover:bg-[#1b2282] text-white text-sm font-semibold shadow-sm hover:shadow-md transition-all active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verifying Session...</span>
                  </>
                ) : (
                  <>
                    <span>Enter Control Plane</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Security Policy Badge */}
          <div className="mt-8 pt-5 border-t border-slate-100 flex items-center justify-between text-[11px] text-[#5a6a85]">
            <div className="flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-[#2832b1]" />
              <span>Same-Origin HttpOnly Cookies</span>
            </div>
            <span className="font-mono text-[10px] text-slate-400">v0.1.0</span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 text-center text-xs text-[#5a6a85]">
        <p>© {new Date().getFullYear()} Prabisha Consulting Limited. All rights reserved. Bengaluru Startup Jobs Map.</p>
      </footer>
    </div>
  );
}
