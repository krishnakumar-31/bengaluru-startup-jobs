"use client";

import React, { useCallback, useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  RefreshCw,
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Compass,
  ShieldAlert,
  Building2,
  Briefcase,
  MapPin,
} from "lucide-react";
import { AdminStatsOverview, AdminChartsResponse, ChartItem } from "@/types/api";
import { adminGetStats, adminGetCharts } from "@/lib/admin-api";
import { formatSalaryRange } from "@/lib/formatters";
import { useAdminAuth } from "@/lib/admin-auth";

// Relative SVG coordinates (viewBox 0 0 600 380) reflecting real Greater Bengaluru corridor geometry
const CORRIDOR_GEO_COORDS: Record<string, { x: number; y: number; code: string }> = {
  peenya: { x: 145, y: 110, code: "PNY" },
  yelahanka: { x: 265, y: 58, code: "YLK" },
  yeshwanthpur: { x: 195, y: 125, code: "YPR" },
  malleshwaram: { x: 235, y: 155, code: "MLM" },
  rajajinagar: { x: 205, y: 185, code: "RJN" },
  cbd: { x: 280, y: 185, code: "CBD" },
  "mg road": { x: 295, y: 185, code: "MGR" },
  indiranagar: { x: 365, y: 175, code: "IND" },
  koramangala: { x: 330, y: 242, code: "KRM" },
  "jp nagar": { x: 265, y: 278, code: "JPN" },
  "bannerghatta road": { x: 288, y: 315, code: "BGR" },
  "hsr layout": { x: 368, y: 276, code: "HSR" },
  bellandur: { x: 430, y: 256, code: "BLR" },
  marathahalli: { x: 455, y: 198, code: "MRH" },
  whitefield: { x: 525, y: 172, code: "WFD" },
  "electronic city": { x: 395, y: 342, code: "ELC" },
  "kalyan nagar": { x: 350, y: 105, code: "KYN" },
  bengaluru: { x: 300, y: 205, code: "BLR" },
};

const SECTOR_PALETTE = [
  "#2832b1",
  "#e17942",
  "#0b132b",
  "#5a6a85",
  "#3b82f6",
  "#10b981",
  "#f59e0b",
];

function getCorridorPoint(label: string, idx: number) {
  const lower = label.toLowerCase();
  for (const [key, coords] of Object.entries(CORRIDOR_GEO_COORDS)) {
    if (lower.includes(key)) {
      return coords;
    }
  }
  // Deterministic fallback ring placement around city center
  const angle = (idx * 1.15) % (Math.PI * 2);
  return {
    x: Math.round(300 + Math.cos(angle) * 145),
    y: Math.round(200 + Math.sin(angle) * 95),
    code: label.slice(0, 3).toUpperCase(),
  };
}

export default function AdminDashboardOverviewPage() {
  const { admin, isLoading: authLoading } = useAdminAuth();
  const [stats, setStats] = useState<AdminStatsOverview | null>(null);
  const [charts, setCharts] = useState<AdminChartsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeCorridor, setActiveCorridor] = useState<string | null>(null);
  const [sectorMode, setSectorMode] = useState<"companies" | "jobs">("companies");
  const [hoveredSector, setHoveredSector] = useState<ChartItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, chartsData] = await Promise.all([
        adminGetStats(),
        adminGetCharts(),
      ]);
      setStats(statsData);
      setCharts(chartsData);
      if (chartsData?.jobs_by_locality?.length > 0) {
        setActiveCorridor((prev) => prev || chartsData.jobs_by_locality[0].label);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load ecosystem overview";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading || !admin) return;
    loadData();
  }, [admin, authLoading, loadData]);

  const consolidatedJobsByStatus = useMemo(() => {
    if (!charts || !charts.jobs_by_status) return [];
    const map = new Map<string, ChartItem>();
    for (const item of charts.jobs_by_status) {
      const cleanLabel = item.label.replace(/JobStatus\./gi, "").trim();
      const lowerKey = cleanLabel.toLowerCase();
      const existing = map.get(lowerKey);
      if (existing) {
        existing.count += item.count;
        existing.percentage = Math.min(100, existing.percentage + item.percentage);
      } else {
        map.set(lowerKey, {
          label: cleanLabel.charAt(0).toUpperCase() + cleanLabel.slice(1).toLowerCase(),
          count: item.count,
          percentage: item.percentage,
        });
      }
    }
    return Array.from(map.values());
  }, [charts]);

  const activeSectorSeries = useMemo(() => {
    if (!charts) return [];
    return sectorMode === "companies"
      ? charts.companies_by_industry
      : charts.jobs_by_industry;
  }, [charts, sectorMode]);

  const sectorDonutSegments = useMemo(() => {
    const total = activeSectorSeries.reduce((acc, s) => acc + s.count, 0) || 1;
    const radius = 64;
    const circumference = 2 * Math.PI * radius;

    return activeSectorSeries.reduce<
      {
        segments: {
          item: ChartItem;
          color: string;
          dasharray: string;
          dashoffset: number;
        }[];
        offset: number;
      }
    >(
      (acc, item, index) => {
        const fraction = item.count / total;
        const strokeLength = fraction * circumference;
        return {
          segments: [
            ...acc.segments,
            {
              item,
              color: SECTOR_PALETTE[index % SECTOR_PALETTE.length],
              dasharray: `${strokeLength} ${circumference}`,
              dashoffset: -acc.offset,
            },
          ],
          offset: acc.offset + strokeLength,
        };
      },
      { segments: [], offset: 0 }
    ).segments;
  }, [activeSectorSeries]);

  const selectedCorridorItem = useMemo(() => {
    if (!charts || !charts.jobs_by_locality?.length) return null;
    return (
      charts.jobs_by_locality.find((l) => l.label === activeCorridor) ||
      charts.jobs_by_locality[0]
    );
  }, [charts, activeCorridor]);

  if (loading && !stats) {
    return (
      <div className="py-24 flex flex-col items-center justify-center space-y-4">
        <div className="w-8 h-8 border-2 border-[#2832b1] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-mono text-[#5a6a85] tracking-widest uppercase">
          Synthesizing Bengaluru Telemetry...
        </p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="bg-white border border-rose-200 p-8 text-center max-w-lg mx-auto my-12 space-y-3">
        <AlertCircle className="w-6 h-6 text-rose-500 mx-auto" />
        <h3 className="text-sm font-bold text-[#0b132b]">Telemetry Unavailable</h3>
        <p className="text-xs text-[#5a6a85]">{error || "Could not synchronize dashboard data."}</p>
        <button
          onClick={loadData}
          className="px-4 py-2 bg-[#2832b1] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry Sync</span>
        </button>
      </div>
    );
  }

  const verifiedPercent =
    stats.total_companies > 0
      ? Math.round((stats.verified_companies / stats.total_companies) * 100)
      : 0;
  const backlogCount = stats.unverified_jobs + stats.unverified_companies;
  const activePercent =
    stats.total_jobs > 0 ? Math.round((stats.active_jobs / stats.total_jobs) * 100) : 0;

  const displayedSector = hoveredSector || activeSectorSeries[0] || null;

  return (
    <div className="space-y-8 pb-16">
      {/* 1. Editorial Intelligence Masthead */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-3 text-[11px] font-mono uppercase tracking-widest text-[#5a6a85]">
            <span className="text-[#2832b1] font-bold">01 // ECOSYSTEM TELEMETRY</span>
            <span className="text-slate-300">·</span>
            <span>GREATER BENGALURU CORRIDORS</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[#0b132b] leading-[1.02]">
            Bengaluru Startup <span className="text-[#2832b1]">Intelligence.</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#5a6a85] max-w-2xl leading-relaxed">
            Real-time geographic clustering, verified corporate entities, and active technical hiring across Karnataka&apos;s primary innovation corridors.
          </p>
        </div>

        {/* Sharp Architectural Action Bar */}
        <div className="flex items-center flex-wrap border border-[#e2e8f0] bg-white divide-x divide-[#e2e8f0] self-start lg:self-auto">
          <Link
            href="/admin/dashboard/companies/new"
            className="px-4 py-2.5 text-xs font-bold text-white bg-[#2832b1] hover:bg-[#1b2282] transition-colors flex items-center gap-1.5"
          >
            <span>+ Startup</span>
          </Link>
          <Link
            href="/admin/dashboard/jobs/new"
            className="px-4 py-2.5 text-xs font-bold text-[#0b132b] hover:bg-[#f8f9fd] transition-colors flex items-center gap-1.5"
          >
            <span>+ Vacancy</span>
          </Link>
          <Link
            href="/admin/dashboard/imports"
            className="px-4 py-2.5 text-xs font-bold text-[#e17942] hover:bg-[#fff3ec] transition-colors"
          >
            CSV Ingestion
          </Link>
          <button
            type="button"
            onClick={loadData}
            className="px-3 py-2.5 text-[#5a6a85] hover:text-[#2832b1] hover:bg-[#f8f9fd] transition-colors cursor-pointer"
            title="Refresh live telemetry"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#2832b1]" : ""}`} />
          </button>
        </div>
      </section>

      {/* 2. Oversized Typographic Metric Ribbon (Zero KPI Card Boxes) */}
      <section className="bg-white border border-[#e2e8f0] grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#e2e8f0]">
        {/* Startups + SVG Radial Verification Ring */}
        <div className="p-6 flex items-center justify-between gap-4 group hover:bg-[#f8f9fd]/60 transition-colors">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#5a6a85] font-bold block">
              01 · Startups Tracked
            </span>
            <div className="text-5xl font-black tracking-tighter text-[#0b132b] tabular-nums mt-2">
              {stats.total_companies}
            </div>
            <div className="mt-2 flex items-center gap-2 text-[11px] font-mono">
              <span className="text-emerald-700 font-bold">{stats.verified_companies} VERIFIED</span>
              <span className="text-slate-300">/</span>
              <span className="text-[#5a6a85]">{stats.unverified_companies} PENDING</span>
            </div>
          </div>

          <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 64 64" className="w-16 h-16 -rotate-90">
              <circle cx="32" cy="32" r="26" fill="none" stroke="#eef1ff" strokeWidth="5" />
              <circle
                cx="32"
                cy="32"
                r="26"
                fill="none"
                stroke="#2832b1"
                strokeWidth="5"
                strokeDasharray={`${(verifiedPercent / 100) * 163.36} 163.36`}
                strokeLinecap="butt"
              />
            </svg>
            <span className="absolute font-mono text-[11px] font-bold text-[#2832b1]">
              {verifiedPercent}%
            </span>
          </div>
        </div>

        {/* Plotted Offices */}
        <div className="p-6 flex flex-col justify-between group hover:bg-[#f8f9fd]/60 transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#5a6a85] font-bold">
              02 · Plotted Offices
            </span>
            <MapPin className="w-3.5 h-3.5 text-[#e17942]" />
          </div>
          <div className="text-5xl font-black tracking-tighter text-[#0b132b] tabular-nums my-2">
            {stats.total_offices}
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-mono text-[#5a6a85]">Geo-anchored coordinates</span>
            <Link
              href="/admin/dashboard/offices"
              className="font-mono font-bold text-[#2832b1] hover:underline inline-flex items-center gap-0.5"
            >
              <span>MAP</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Open Vacancies */}
        <div className="p-6 flex flex-col justify-between group hover:bg-[#f8f9fd]/60 transition-colors">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#5a6a85] font-bold">
              03 · Total Roles
            </span>
            <Briefcase className="w-3.5 h-3.5 text-[#2832b1]" />
          </div>
          <div className="text-5xl font-black tracking-tighter text-[#0b132b] tabular-nums my-2">
            {stats.total_jobs}
          </div>
          <div className="space-y-1.5">
            <div className="w-full h-1 bg-slate-100 overflow-hidden flex">
              <div className="bg-emerald-600 h-full" style={{ width: `${activePercent}%` }} />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-emerald-700 font-bold">{stats.active_jobs} ACTIVE</span>
              <span className="text-[#5a6a85]">{stats.expired_jobs} CLOSED/EXP</span>
            </div>
          </div>
        </div>

        {/* Verification Backlog */}
        <Link
          href="/admin/dashboard/verification"
          className="p-6 flex flex-col justify-between bg-[#fff8f5] hover:bg-[#fff3ec] transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#c45e28] font-bold">
              04 · Audit Backlog
            </span>
            <ShieldAlert className="w-4 h-4 text-[#e17942]" />
          </div>
          <div className="text-5xl font-black tracking-tighter text-[#e17942] tabular-nums my-2">
            {backlogCount}
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-[#5a6a85]">
              {stats.unverified_companies} cos · {stats.unverified_jobs} roles
            </span>
            <span className="font-bold text-[#c45e28] inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
              <span>REVIEW</span>
              <ArrowRight className="w-3 h-3" />
            </span>
          </div>
        </Link>
      </section>

      {/* 3. Spatial Topology Stage + Radial Sector Matrix */}
      <section className="bg-white border border-[#e2e8f0] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#e2e8f0]">
        {/* Left (7 cols): Interactive Bengaluru Spatial Cluster Topology */}
        <div className="lg:col-span-7 flex flex-col">
          <div className="px-6 py-4 border-b border-[#e8ecf4] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Compass className="w-4 h-4 text-[#2832b1]" />
              <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-[#0b132b]">
                Bengaluru Corridor Spatial Topology
              </h2>
            </div>
            <Link
              href="/admin/dashboard/offices"
              className="text-[11px] font-mono font-bold text-[#2832b1] hover:underline flex items-center gap-1"
            >
              <span>OPEN LEAFLET GRID</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Interactive SVG Spatial Visualization */}
          <div className="relative bg-[#f8f9fd]/60 p-4 sm:p-6 flex-1 flex flex-col justify-between min-h-[360px]">
            <svg
              viewBox="0 0 600 380"
              className="w-full h-[290px] sm:h-[320px] select-none overflow-visible"
              role="img"
              aria-label="Bengaluru Startup Tech Corridor Spatial Cluster Map"
            >
              {/* Concentric Metropolitan Ring Roads */}
              <circle cx="300" cy="195" r="55" fill="none" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 3" />
              <circle cx="300" cy="195" r="115" fill="none" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 4" />
              <ellipse cx="320" cy="200" rx="220" ry="152" fill="none" stroke="#e2e8f0" strokeWidth="1" />

              {/* Arterial Corridors (ORR, Hosur Rd, Old Madras Rd) */}
              <path d="M 110 195 L 545 170" stroke="#e8ecf4" strokeWidth="1.2" />
              <path d="M 280 40 L 400 355" stroke="#e8ecf4" strokeWidth="1.2" />
              <text x="530" y="155" className="fill-slate-400 text-[9px] font-mono">EAST / WFD</text>
              <text x="380" y="365" className="fill-slate-400 text-[9px] font-mono">SOUTH / HOSUR RD</text>
              <text x="120" y="95" className="fill-slate-400 text-[9px] font-mono">NW / PEENYA</text>

              {/* Connecting Vector Spoke Lines + Nodes */}
              {charts?.jobs_by_locality.map((item, idx) => {
                const pt = getCorridorPoint(item.label, idx);
                const isSelected = selectedCorridorItem?.label === item.label;
                const radius = Math.max(7, Math.min(26, 6 + item.percentage * 0.45));

                return (
                  <g
                    key={`svg-loc-${item.label}`}
                    className="cursor-pointer group"
                    onMouseEnter={() => setActiveCorridor(item.label)}
                    onClick={() => setActiveCorridor(item.label)}
                  >
                    <line
                      x1={290}
                      y1={190}
                      x2={pt.x}
                      y2={pt.y}
                      stroke={isSelected ? "#2832b1" : "#cbd5e1"}
                      strokeWidth={isSelected ? 1.5 : 0.8}
                      strokeDasharray={isSelected ? undefined : "2 2"}
                    />
                    {isSelected && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={radius + 7}
                        fill="#2832b1"
                        fillOpacity="0.1"
                        stroke="#2832b1"
                        strokeWidth="1"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={radius}
                      fill={isSelected ? "#e17942" : "#2832b1"}
                      fillOpacity={isSelected ? 0.95 : 0.82}
                      stroke="#ffffff"
                      strokeWidth="2"
                      className="transition-all duration-300"
                    />
                    <text
                      x={pt.x}
                      y={pt.y + 3}
                      textAnchor="middle"
                      className="fill-white text-[9px] font-mono font-bold pointer-events-none"
                    >
                      {item.count}
                    </text>
                    <text
                      x={pt.x}
                      y={pt.y + radius + 12}
                      textAnchor="middle"
                      className={`text-[10px] font-mono transition-colors ${
                        isSelected ? "fill-[#0b132b] font-bold" : "fill-[#5a6a85]"
                      }`}
                    >
                      {item.label}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Bottom Corridor Horizontal Strip */}
            <div className="mt-4 pt-4 border-t border-[#e2e8f0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {selectedCorridorItem ? (
                <div className="flex items-center gap-3">
                  <span className="px-2 py-1 bg-[#e17942] text-white font-mono text-[10px] font-bold uppercase">
                    ACTIVE NODE
                  </span>
                  <div>
                    <div className="text-sm font-bold text-[#0b132b]">
                      {selectedCorridorItem.label}
                    </div>
                    <div className="text-[11px] font-mono text-[#5a6a85]">
                      {selectedCorridorItem.count} openings · {selectedCorridorItem.percentage}% of Bengaluru demand
                    </div>
                  </div>
                </div>
              ) : (
                <span className="text-xs text-[#5a6a85]">No corridor telemetry recorded</span>
              )}

              <div className="flex flex-wrap gap-1.5">
                {charts?.jobs_by_locality.slice(0, 6).map((loc) => {
                  const active = selectedCorridorItem?.label === loc.label;
                  return (
                    <button
                      key={`pill-${loc.label}`}
                      type="button"
                      onClick={() => setActiveCorridor(loc.label)}
                      className={`px-2 py-1 text-[10px] font-mono border transition-colors cursor-pointer ${
                        active
                          ? "bg-[#2832b1] text-white border-[#2832b1] font-bold"
                          : "bg-white text-[#5a6a85] border-[#e2e8f0] hover:border-[#2832b1]"
                      }`}
                    >
                      {loc.label} ({loc.count})
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right (5 cols): Interactive Radial Sector Allocation & Status Strip */}
        <div className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="px-6 py-4 border-b border-[#e8ecf4] flex items-center justify-between gap-2">
              <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-[#0b132b]">
                Sector Allocation
              </h2>
              <div className="inline-flex border border-[#e2e8f0] bg-[#f8f9fd]">
                <button
                  type="button"
                  onClick={() => {
                    setSectorMode("companies");
                    setHoveredSector(null);
                  }}
                  className={`px-2.5 py-1 text-[10px] font-mono font-bold uppercase cursor-pointer transition-colors ${
                    sectorMode === "companies"
                      ? "bg-[#2832b1] text-white"
                      : "text-[#5a6a85] hover:text-[#0b132b]"
                  }`}
                >
                  Startups
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSectorMode("jobs");
                    setHoveredSector(null);
                  }}
                  className={`px-2.5 py-1 text-[10px] font-mono font-bold uppercase cursor-pointer transition-colors ${
                    sectorMode === "jobs"
                      ? "bg-[#e17942] text-white"
                      : "text-[#5a6a85] hover:text-[#0b132b]"
                  }`}
                >
                  Roles
                </button>
              </div>
            </div>

            {/* Interactive SVG Radial Donut */}
            <div className="p-6 flex flex-col sm:flex-row items-center gap-6">
              <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 160 160" className="w-40 h-40 -rotate-90">
                  <circle cx="80" cy="80" r="64" fill="none" stroke="#f1f5f9" strokeWidth="16" />
                  {sectorDonutSegments.map((seg) => {
                    const isActive = displayedSector?.label === seg.item.label;
                    return (
                      <circle
                        key={`donut-${seg.item.label}`}
                        cx="80"
                        cy="80"
                        r="64"
                        fill="none"
                        stroke={seg.color}
                        strokeWidth={isActive ? 20 : 15}
                        strokeDasharray={seg.dasharray}
                        strokeDashoffset={seg.dashoffset}
                        className="transition-all duration-300 cursor-pointer"
                        onMouseEnter={() => setHoveredSector(seg.item)}
                      />
                    );
                  })}
                </svg>
                {displayedSector && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 pointer-events-none">
                    <span className="text-2xl font-black text-[#0b132b] tabular-nums leading-none">
                      {displayedSector.percentage}%
                    </span>
                    <span className="text-[10px] font-mono text-[#5a6a85] truncate max-w-[92px] mt-1">
                      {displayedSector.label}
                    </span>
                  </div>
                )}
              </div>

              {/* Interactive Legend Table */}
              <div className="flex-1 w-full divide-y divide-[#e8ecf4]">
                {sectorDonutSegments.slice(0, 6).map((seg) => {
                  const isActive = displayedSector?.label === seg.item.label;
                  return (
                    <div
                      key={`leg-${seg.item.label}`}
                      onMouseEnter={() => setHoveredSector(seg.item)}
                      className={`py-2 px-2 flex items-center justify-between text-xs cursor-pointer transition-colors ${
                        isActive ? "bg-[#f8f9fd]" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 shrink-0"
                          style={{ backgroundColor: seg.color }}
                        />
                        <span className="truncate font-medium text-[#0b132b]">
                          {seg.item.label}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-[#0b132b] shrink-0 ml-2">
                        {seg.item.count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Job Status Balance Strip */}
          <div className="px-6 py-4 border-t border-[#e8ecf4] bg-[#f8f9fd]/50">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#5a6a85]">
                Job Status Distribution
              </span>
              <span className="font-mono text-[10px] text-emerald-700 font-bold">
                PIPELINE BREAKDOWN
              </span>
            </div>
            <div className="grid grid-cols-3 divide-x divide-[#e2e8f0] border border-[#e2e8f0] bg-white">
              {consolidatedJobsByStatus.map((st) => (
                <div key={`st-${st.label}`} className="p-2.5 text-center">
                  <div className="text-lg font-black text-[#0b132b] tabular-nums">
                    {st.count}
                  </div>
                  <div className="text-[10px] font-mono uppercase text-[#5a6a85] truncate">
                    {st.label} ({st.percentage}%)
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Asymmetric Editorial Ledger: Startup Onboarding Timeline + Vacancy Ticker */}
      <section className="bg-white border border-[#e2e8f0] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#e2e8f0]">
        {/* Left (5 cols): Continuous Vertical Onboarding Timeline */}
        <div className="lg:col-span-5 p-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#e8ecf4]">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#2832b1]" />
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#0b132b]">
                Recent Startup Onboarding
              </h3>
            </div>
            <Link
              href="/admin/dashboard/companies"
              className="text-[11px] font-mono font-bold text-[#2832b1] hover:underline"
            >
              ALL STARTUPS →
            </Link>
          </div>

          <div className="mt-5 relative pl-5 border-l border-[#e2e8f0] space-y-5">
            {stats.recent_companies.map((comp) => (
              <div key={`tl-${comp.id}`} className="relative group">
                <span
                  className={`absolute -left-[25px] top-1 w-2.5 h-2.5 rounded-full border-2 border-white ${
                    comp.is_verified ? "bg-emerald-600" : "bg-[#e17942]"
                  }`}
                />
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#0b132b] group-hover:text-[#2832b1] transition-colors">
                        {comp.name}
                      </span>
                      <span
                        className={`text-[9px] font-mono uppercase font-bold px-1.5 py-0.5 ${
                          comp.is_verified
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-[#fff3ec] text-[#c45e28]"
                        }`}
                      >
                        {comp.is_verified ? "Verified" : "Review"}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-[#5a6a85] mt-0.5">
                      {comp.industry || "Technology"} · /{comp.slug}
                    </div>
                  </div>
                  <Link
                    href={`/admin/dashboard/companies/${comp.id}/edit`}
                    className="opacity-70 group-hover:opacity-100 text-[11px] font-mono font-bold text-[#2832b1] hover:underline shrink-0"
                  >
                    EDIT
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right (7 cols): High-Density Vacancy Ledger */}
        <div className="lg:col-span-7 p-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#e8ecf4]">
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#e17942]" />
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#0b132b]">
                Latest Opportunity Ledger
              </h3>
            </div>
            <Link
              href="/admin/dashboard/jobs"
              className="text-[11px] font-mono font-bold text-[#2832b1] hover:underline"
            >
              JOB EXPLORER →
            </Link>
          </div>

          <div className="divide-y divide-[#e8ecf4] mt-1">
            {stats.recent_jobs.map((job) => (
              <div
                key={`ledger-${job.id}`}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#f8f9fd]/70 px-2 -mx-2 transition-colors group"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#0b132b] group-hover:text-[#2832b1] transition-colors truncate">
                    {job.title}
                  </div>
                  <div className="text-[11px] font-mono text-[#5a6a85] mt-0.5 flex items-center gap-2 flex-wrap">
                    <span className="font-sans font-semibold text-[#0b132b]">
                      {job.company?.name || "Startup"}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span>{job.locality || job.office?.locality || "Bengaluru"}</span>
                    <span className="text-slate-300">·</span>
                    <span className="uppercase">{job.employment_type?.replace("_", " ")}</span>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <span className="font-mono text-xs font-bold text-[#2832b1] tabular-nums">
                    {formatSalaryRange(job.salary_min, job.salary_max, job.currency || "INR")}
                  </span>
                  <Link
                    href={`/admin/dashboard/jobs/${job.id}/edit`}
                    className="px-2.5 py-1 border border-[#e2e8f0] group-hover:border-[#2832b1] text-[10px] font-mono font-bold text-[#0b132b] group-hover:text-[#2832b1] transition-colors"
                  >
                    INSPECT
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
