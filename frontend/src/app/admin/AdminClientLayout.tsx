"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Loader2,
  Menu,
  X,
  Layers,
  LogOut,
  Building2,
  Briefcase,
  MapPin,
  UploadCloud,
  CheckCircle2,
  Settings,
  Command,
  ArrowUpRight,
  Search,
  Plus,
} from "lucide-react";
import { AdminAuthProvider, useAdminAuth } from "@/lib/admin-auth";

const NAV_ITEMS = [
  { id: "01", label: "Overview", group: "INTELLIGENCE", href: "/admin/dashboard", icon: Layers },
  { id: "02", label: "Companies", group: "INTELLIGENCE", href: "/admin/dashboard/companies", icon: Building2 },
  { id: "03", label: "Jobs", group: "INTELLIGENCE", href: "/admin/dashboard/jobs", icon: Briefcase },
  { id: "04", label: "Offices", group: "INTELLIGENCE", href: "/admin/dashboard/offices", icon: MapPin },
  { id: "05", label: "Data Import", group: "OPERATIONS", href: "/admin/dashboard/imports", icon: UploadCloud },
  { id: "06", label: "Verification", group: "OPERATIONS", href: "/admin/dashboard/verification", icon: CheckCircle2 },
  { id: "07", label: "Settings", group: "GOVERNANCE", href: "/admin/dashboard/settings", icon: Settings },
];

const QUICK_COMMANDS = [
  { label: "Register New Startup", hint: "Companies / Create", href: "/admin/dashboard/companies/new", icon: Plus },
  { label: "Post New Vacancy", hint: "Jobs / Create", href: "/admin/dashboard/jobs/new", icon: Plus },
  { label: "Inspect MCA Verification Queue", hint: "Auditor Workspace", href: "/admin/dashboard/verification", icon: CheckCircle2 },
  { label: "Open Geospatial Office Map", hint: "Bengaluru Grid", href: "/admin/dashboard/offices", icon: MapPin },
  { label: "Import 35-Column CSV Dataset", hint: "Data Operations", href: "/admin/dashboard/imports", icon: UploadCloud },
];

function AdminLayoutContent({ children }: { children: React.ReactNode }) {
  const { admin, logout, isLoading } = useAdminAuth();
  const pathname = usePathname();
  const router = useRouter();

  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState<boolean>(false);
  const [cmdOpen, setCmdOpen] = useState<boolean>(false);
  const [cmdQuery, setCmdQuery] = useState<string>("");

  // Keyboard shortcut Ctrl+K / Cmd+K for Command Switcher
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const activeNav = useMemo(() => {
    return (
      NAV_ITEMS.find(
        (item) =>
          pathname === item.href ||
          (item.href !== "/admin/dashboard" && pathname.startsWith(item.href))
      ) || NAV_ITEMS[0]
    );
  }, [pathname]);

  const filteredCommands = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    const navMatches = NAV_ITEMS.filter(
      (i) => !q || i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q) || i.id.includes(q)
    ).map((i) => ({
      label: i.label,
      hint: `${i.id} · ${i.group}`,
      href: i.href,
      icon: i.icon,
    }));

    const quickMatches = QUICK_COMMANDS.filter(
      (c) => !q || c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q)
    );

    return { navMatches, quickMatches };
  }, [cmdQuery]);

  // For /admin/login, render without admin chrome
  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const isVerifying = isLoading || !admin;

  const getSubRouteLabel = () => {
    if (pathname.includes("/companies/new")) return "Register Entity";
    if (pathname.includes("/companies/") && pathname.includes("/edit")) return "Edit Dossier";
    if (pathname.includes("/jobs/new")) return "Create Role";
    if (pathname.includes("/jobs/") && pathname.includes("/edit")) return "Edit Role";
    return null;
  };

  const subLabel = getSubRouteLabel();

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f9fd] text-[#0b132b] font-sans relative selection:bg-[#2832b1]/15 selection:text-[#2832b1]">
      {/* Authorization Holding Screen */}
      {isVerifying && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white px-4 text-center">
          <div className="flex h-12 w-12 items-center justify-center border border-[#2832b1]/20 bg-[#eef1ff] text-[#2832b1] mb-4">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#0b132b]">
            Verifying Administrative Authority
          </p>
          <p className="text-[11px] text-[#5a6a85] mt-1 font-mono">
            PRABISHA TECH HUB // SUPER ADMIN
          </p>
        </div>
      )}

      {/* Editorial Architectural Masthead + Horizontal Destination Strip */}
      <header
        className={`sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#e2e8f0] ${
          isVerifying ? "invisible pointer-events-none" : ""
        }`}
        aria-hidden={isVerifying}
      >
        {/* Top Masthead Band */}
        <div className="h-14 px-4 sm:px-6 lg:px-10 flex items-center justify-between border-b border-[#e8ecf4]">
          <div className="flex items-center gap-4">
            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 text-[#0b132b] hover:text-[#2832b1] border border-[#e2e8f0] transition-colors cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Brand Lockup */}
            <Link href="/admin/dashboard" className="flex items-center gap-3 group">
              <div className="relative h-6 w-28">
                <Image
                  src="/prabisha-logo.png"
                  alt="Prabisha Consulting"
                  fill
                  className="object-contain object-left"
                  priority
                />
              </div>
              <span className="hidden sm:inline-block h-4 w-px bg-[#e2e8f0]" />
              <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-mono tracking-widest uppercase">
                <span className="text-[#2832b1] font-bold">Tech Hub</span>
                <span className="text-slate-300">/</span>
                <span className="text-[#e17942] font-semibold">BLR Spatial</span>
              </div>
            </Link>

            {/* Route Coordinate Indicator */}
            <div className="hidden md:flex items-center gap-2 pl-3 border-l border-[#e2e8f0] text-[11px] font-mono">
              <span className="text-[#2832b1] font-bold">{activeNav.id}</span>
              <span className="text-slate-300">—</span>
              <span className="text-[#5a6a85] uppercase tracking-wider">{activeNav.group}</span>
              {subLabel && (
                <>
                  <span className="text-slate-300">/</span>
                  <span className="text-[#e17942] font-semibold">{subLabel}</span>
                </>
              )}
            </div>
          </div>

          {/* Right Masthead Controls */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Command Switcher Trigger */}
            <button
              type="button"
              onClick={() => {
                setCmdQuery("");
                setCmdOpen(true);
              }}
              className="hidden sm:inline-flex items-center gap-3 px-3 py-1.5 bg-[#f8f9fd] hover:bg-[#eef1ff]/60 border border-[#e2e8f0] hover:border-[#2832b1]/40 text-xs text-[#5a6a85] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <Search className="h-3.5 w-3.5 text-[#2832b1]" />
                <span>Jump to workspace...</span>
              </span>
              <kbd className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-[#0b132b] bg-white border border-[#e2e8f0]">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>

            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#e2e8f0] hover:border-[#0b132b] bg-white text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0b132b] transition-colors"
            >
              <span>Public Map</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#e17942]" />
            </Link>

            {/* Live Gateway Indicator + Operator Chip */}
            <div className="hidden md:flex items-center gap-2.5 pl-3 border-l border-[#e2e8f0]">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-mono text-[11px] font-semibold text-[#0b132b]">
                  {admin?.username || "admin"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(true)}
                className="p-1.5 text-[#5a6a85] hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                title="Sign out of control plane"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Architectural Navigation Strip */}
        <nav
          aria-label="Primary Admin Navigation"
          className="hidden lg:flex items-center justify-between px-6 lg:px-10 bg-[#f8f9fd]/75 h-11"
        >
          <div className="flex items-center h-full overflow-x-auto no-scrollbar">
            {NAV_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== "/admin/dashboard" && pathname.startsWith(item.href));
              const prevGroup = idx > 0 ? NAV_ITEMS[idx - 1].group : item.group;
              const showGroupDivider = idx > 0 && prevGroup !== item.group;

              return (
                <React.Fragment key={item.href}>
                  {showGroupDivider && (
                    <span className="h-4 w-px bg-[#e2e8f0] mx-2 shrink-0" aria-hidden="true" />
                  )}
                  <Link
                    href={item.href}
                    className={`relative h-full inline-flex items-center gap-2 px-3.5 text-xs transition-colors whitespace-nowrap group ${
                      isActive
                        ? "text-[#2832b1] font-bold bg-white"
                        : "text-[#5a6a85] hover:text-[#0b132b] hover:bg-white/60 font-medium"
                    }`}
                  >
                    <span
                      className={`font-mono text-[10px] ${
                        isActive ? "text-[#e17942] font-bold" : "text-slate-400 group-hover:text-[#2832b1]"
                      }`}
                    >
                      {item.id}
                    </span>
                    <Icon
                      className={`h-3.5 w-3.5 ${
                        isActive ? "text-[#2832b1]" : "text-slate-400 group-hover:text-[#0b132b]"
                      }`}
                    />
                    <span>{item.label}</span>

                    {/* Sharp Bottom Active Rule */}
                    {isActive && (
                      <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2832b1]" />
                    )}
                  </Link>
                </React.Fragment>
              );
            })}
          </div>

          <div className="text-[10px] font-mono text-[#5a6a85] flex items-center gap-3 shrink-0">
            <span>BENGALURU ECOSYSTEM // CTRL+K</span>
          </div>
        </nav>
      </header>

      {/* Main Content Canvas */}
      <main
        key={pathname}
        className={`flex-1 admin-canvas admin-page-enter ${
          isVerifying ? "invisible pointer-events-none" : ""
        }`}
        aria-hidden={isVerifying}
      >
        <div className="px-4 sm:px-6 lg:px-10 py-6 lg:py-8 max-w-[1600px] mx-auto w-full">
          {children}
        </div>
      </main>

      {/* Command Palette Switcher (Ctrl+K) */}
      {!isVerifying && cmdOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-[#0b132b]/35 backdrop-blur-xs animate-in fade-in duration-150">
          <div
            className="fixed inset-0"
            onClick={() => setCmdOpen(false)}
          />
          <div className="relative z-10 w-full max-w-xl bg-white border border-[#0b132b]/15 shadow-2xl overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#e2e8f0]">
              <Search className="h-4 w-4 text-[#2832b1] shrink-0" />
              <input
                type="text"
                autoFocus
                placeholder="Type a workspace, page number (01–07), or quick action..."
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                className="flex-1 text-xs text-[#0b132b] placeholder-slate-400 bg-transparent focus:outline-none font-medium"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="text-[10px] font-mono px-1.5 py-0.5 border border-[#e2e8f0] text-[#5a6a85] hover:text-[#0b132b]"
              >
                ESC
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto divide-y divide-[#e8ecf4]">
              {filteredCommands.navMatches.length > 0 && (
                <div className="p-2">
                  <div className="px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-widest text-slate-400 font-bold">
                    Workspaces
                  </div>
                  {filteredCommands.navMatches.map((entry) => {
                    const Icon = entry.icon;
                    return (
                      <button
                        key={entry.href}
                        type="button"
                        onClick={() => {
                          setCmdOpen(false);
                          router.push(entry.href);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-[#eef1ff]/60 transition-colors group cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 text-[#2832b1]" />
                          <span className="text-xs font-semibold text-[#0b132b] group-hover:text-[#2832b1]">
                            {entry.label}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-[#5a6a85]">
                          {entry.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {filteredCommands.quickMatches.length > 0 && (
                <div className="p-2">
                  <div className="px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-widest text-slate-400 font-bold">
                    Direct Actions
                  </div>
                  {filteredCommands.quickMatches.map((act) => {
                    const Icon = act.icon;
                    return (
                      <button
                        key={act.href + act.label}
                        type="button"
                        onClick={() => {
                          setCmdOpen(false);
                          router.push(act.href);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-[#fff3ec]/70 transition-colors group cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 text-[#e17942]" />
                          <span className="text-xs font-semibold text-[#0b132b]">
                            {act.label}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-[#e17942]">
                          {act.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Slide-out Drawer */}
      {!isVerifying && mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0b132b]/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white border-r border-[#e2e8f0] flex flex-col z-10 shadow-2xl animate-in slide-in-from-left duration-200">
            <div className="h-14 px-5 border-b border-[#e2e8f0] flex items-center justify-between">
              <div className="relative h-6 w-28">
                <Image
                  src="/prabisha-logo.png"
                  alt="Prabisha Consulting"
                  fill
                  className="object-contain object-left"
                />
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto divide-y divide-[#e8ecf4]">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/admin/dashboard" && pathname.startsWith(item.href));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center justify-between px-5 py-3.5 text-xs transition-colors ${
                      isActive
                        ? "bg-[#eef1ff]/60 text-[#2832b1] font-bold border-l-4 border-l-[#2832b1]"
                        : "text-[#5a6a85] hover:text-[#0b132b]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[10px] text-[#e17942]">{item.id}</span>
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </div>
                    <span className="font-mono text-[9px] text-slate-400">{item.group}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="p-4 border-t border-[#e2e8f0] space-y-2 bg-[#f8f9fd]">
              <div className="flex items-center justify-between text-xs px-1 pb-2">
                <span className="font-mono text-[#0b132b] font-semibold">
                  {admin?.username || "admin"}
                </span>
                <span className="font-mono text-[10px] text-emerald-600 uppercase">Active</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowLogoutConfirm(true);
                }}
                className="w-full h-10 flex items-center justify-center gap-2 border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 transition cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Logout */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b132b]/40 backdrop-blur-xs p-4 animate-in fade-in-50 duration-150">
          <div className="w-full max-w-sm bg-white border border-[#e2e8f0] p-6 shadow-2xl space-y-4">
            <div className="w-9 h-9 bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
              <LogOut className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0b132b]">Terminate Admin Session?</h3>
              <p className="text-xs text-[#5a6a85] mt-1.5 leading-relaxed">
                You will be signed out of the Prabisha Tech Hub administrative control plane and local session cookies will be cleared.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#e8ecf4]">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="px-4 py-2 text-xs font-semibold text-[#5a6a85] hover:text-[#0b132b] border border-transparent hover:border-[#e2e8f0] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutConfirm(false);
                  logout();
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition cursor-pointer"
              >
                Confirm Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminAuthProvider>
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </AdminAuthProvider>
  );
}
