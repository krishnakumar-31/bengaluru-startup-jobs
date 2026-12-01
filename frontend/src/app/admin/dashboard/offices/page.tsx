"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  MapPin,
  Plus,
  Edit3,
  Trash2,
  AlertTriangle,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
  RotateCcw,
  Compass,
  Search,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";
import {
  adminGetOffices,
  adminCreateOffice,
  adminUpdateOffice,
  adminDeleteOffice,
  adminGetCompanies,
} from "@/lib/admin-api";
import { OfficeResponse, ApiCompany } from "@/types/api";

const OfficeMap = dynamic(() => import("./OfficeMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[520px] bg-[#f8f9fd] flex flex-col items-center justify-center text-[#5a6a85] gap-3">
      <div className="w-10 h-10 bg-[#eef1ff] border border-[#2832b1]/20 flex items-center justify-center text-[#2832b1]">
        <Compass className="h-5 w-5 animate-pulse" />
      </div>
      <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#0b132b] uppercase">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2832b1]" />
        <span>Mounting Bengaluru Geospatial Grid...</span>
      </div>
    </div>
  ),
});

// Greater Bengaluru Bounding Box constants
const BENGALURU_BOUNDS = {
  minLat: 12.7,
  maxLat: 13.25,
  minLng: 77.35,
  maxLng: 77.85,
};

const CORRIDOR_PRESETS = [
  { name: "Koramangala", lat: 12.9352, lng: 77.6245, pin: "560034" },
  { name: "HSR Layout", lat: 12.9121, lng: 77.6446, pin: "560102" },
  { name: "Indiranagar", lat: 12.9784, lng: 77.6408, pin: "560038" },
  { name: "Bellandur", lat: 12.9304, lng: 77.6784, pin: "560103" },
  { name: "Whitefield", lat: 12.9698, lng: 77.75, pin: "560066" },
  { name: "Electronic City", lat: 12.8452, lng: 77.6602, pin: "560100" },
  { name: "CBD / MG Road", lat: 12.9756, lng: 77.6066, pin: "560001" },
];

export default function AdminOfficesPage() {
  const [offices, setOffices] = useState<(OfficeResponse & { company_name?: string | null })[]>([]);
  const [companies, setCompanies] = useState<ApiCompany[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Selected office for map & floating panel sync
  const [selectedOfficeId, setSelectedOfficeId] = useState<number | null>(null);
  const [panelOpen, setPanelOpen] = useState(true);
  const [panelMode, setPanelMode] = useState<"inspect" | "edit" | "create" | "delete">("inspect");

  // Filters
  const [companyFilter, setCompanyFilter] = useState<string>("all");
  const [localityFilter, setLocalityFilter] = useState<string>("");

  // Form state for inline Create/Edit inside spatial panel
  const [editingOffice, setEditingOffice] = useState<OfficeResponse | null>(null);
  const [formCompanyId, setFormCompanyId] = useState<number | "">("");
  const [formName, setFormName] = useState("");
  const [formIsHeadquarters, setFormIsHeadquarters] = useState(false);
  const [formLocality, setFormLocality] = useState("Koramangala");
  const [formAddress, setFormAddress] = useState("");
  const [formCity, setFormCity] = useState("Bengaluru");
  const [formState, setFormState] = useState("Karnataka");
  const [formPostalCode, setFormPostalCode] = useState("560034");
  const [formLatitude, setFormLatitude] = useState<number | "">(12.9352);
  const [formLongitude, setFormLongitude] = useState<number | "">(77.6245);
  const [formSaving, setFormSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete state
  const [deleting, setDeleting] = useState(false);
  const [forceDelete, setForceDelete] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchOffices = async (localityOverride?: string) => {
    try {
      setLoading(true);
      setActionError(null);
      const loc = localityOverride !== undefined ? localityOverride : localityFilter;
      const res = await adminGetOffices({
        page,
        limit,
        company_id: companyFilter && companyFilter !== "all" ? Number(companyFilter) : undefined,
        locality: loc.trim() || undefined,
      });
      setOffices(res.items);
      setTotal(res.total);
      setTotalPages(Math.ceil(res.total / limit) || 1);
      if (res.items.length > 0) {
        setSelectedOfficeId((prev) =>
          prev && res.items.some((o) => o.id === prev) ? prev : res.items[0].id
        );
      } else {
        setSelectedOfficeId(null);
      }
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Failed to load physical office locations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    adminGetCompanies({ limit: 150 })
      .then((c) => setCompanies(c.items))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchOffices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, companyFilter]);

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchOffices();
  };

  const handleResetFilters = () => {
    setCompanyFilter("all");
    setLocalityFilter("");
    setPage(1);
    fetchOffices("");
  };

  const handleCorridorClick = (corridorName: string) => {
    const next = localityFilter.toLowerCase() === corridorName.toLowerCase() ? "" : corridorName;
    setLocalityFilter(next);
    setPage(1);
    fetchOffices(next);
  };

  const startCreate = () => {
    setEditingOffice(null);
    setFormCompanyId(companies[0]?.id || "");
    setFormName("");
    setFormIsHeadquarters(false);
    setFormLocality("Koramangala");
    setFormAddress("");
    setFormCity("Bengaluru");
    setFormState("Karnataka");
    setFormPostalCode("560034");
    setFormLatitude(12.9352);
    setFormLongitude(77.6245);
    setFormError(null);
    setPanelMode("create");
    setPanelOpen(true);
  };

  const startEdit = (office: OfficeResponse) => {
    setEditingOffice(office);
    setFormCompanyId(office.company_id);
    setFormName(office.name || "");
    setFormIsHeadquarters(Boolean(office.is_headquarters));
    setFormLocality(office.locality || "");
    setFormAddress(office.address || "");
    setFormCity(office.city || "Bengaluru");
    setFormState(office.state || "Karnataka");
    setFormPostalCode(office.postal_code || "");
    setFormLatitude(office.latitude ?? "");
    setFormLongitude(office.longitude ?? "");
    setFormError(null);
    setPanelMode("edit");
    setPanelOpen(true);
  };

  const applyPreset = (preset: (typeof CORRIDOR_PRESETS)[0]) => {
    setFormLocality(preset.name);
    setFormLatitude(preset.lat);
    setFormLongitude(preset.lng);
    setFormPostalCode(preset.pin);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCompanyId) {
      setFormError("Please select a target company.");
      return;
    }

    const lat = Number(formLatitude);
    const lng = Number(formLongitude);

    if (
      isNaN(lat) ||
      isNaN(lng) ||
      lat < BENGALURU_BOUNDS.minLat ||
      lat > BENGALURU_BOUNDS.maxLat ||
      lng < BENGALURU_BOUNDS.minLng ||
      lng > BENGALURU_BOUNDS.maxLng
    ) {
      setFormError(
        `Coordinates must fall within Greater Bengaluru bounds (Lat: ${BENGALURU_BOUNDS.minLat}–${BENGALURU_BOUNDS.maxLat}, Lng: ${BENGALURU_BOUNDS.minLng}–${BENGALURU_BOUNDS.maxLng}).`
      );
      return;
    }

    setFormSaving(true);
    setFormError(null);

    const payload = {
      company_id: Number(formCompanyId),
      name: formName.trim() || undefined,
      is_headquarters: formIsHeadquarters,
      locality: formLocality.trim() || undefined,
      address: formAddress.trim() || undefined,
      city: formCity.trim() || "Bengaluru",
      state: formState.trim() || "Karnataka",
      postal_code: formPostalCode.trim() || undefined,
      latitude: lat,
      longitude: lng,
    };

    try {
      if (panelMode === "edit" && editingOffice) {
        const updated = await adminUpdateOffice(editingOffice.id, payload);
        setSelectedOfficeId(updated.id);
      } else {
        const created = await adminCreateOffice(payload);
        setSelectedOfficeId(created.id);
      }
      setPanelMode("inspect");
      fetchOffices();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Failed to save location");
    } finally {
      setFormSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!selectedOffice) return;
    try {
      setDeleting(true);
      setActionError(null);
      await adminDeleteOffice(selectedOffice.id, forceDelete);
      setForceDelete(false);
      setPanelMode("inspect");
      setSelectedOfficeId(null);
      fetchOffices();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Failed to delete office record");
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters = Boolean((companyFilter && companyFilter !== "all") || localityFilter);

  const selectedOffice = offices.find((o) => o.id === selectedOfficeId) || offices[0] || null;
  const hqCount = offices.filter((o) => o.is_headquarters).length;

  return (
    <div className="space-y-5 pb-12">
      {/* 1. Compact Editorial Masthead with Inline Spatial Telemetry */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#e2e8f0] pb-5">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-[#5a6a85] mb-1.5">
            <span className="text-[#2832b1] font-bold">04 // GEOGRAPHIC INTELLIGENCE</span>
            <span className="text-slate-300">·</span>
            <span>{total} PLOTTED PREMISES</span>
            <span className="text-slate-300">·</span>
            <span className="text-[#e17942] font-bold">{hqCount} CORPORATE HQ</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#0b132b]">
            Bengaluru Spatial Network
          </h1>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => fetchOffices()}
            className="px-3 py-2 border border-[#e2e8f0] bg-white hover:border-[#2832b1] text-[#0b132b] text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            title="Reload coordinates"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#2832b1]" : ""}`} />
            <span>SYNC</span>
          </button>

          <button
            type="button"
            onClick={() => setPanelOpen((p) => !p)}
            className="px-3 py-2 border border-[#e2e8f0] bg-white hover:border-[#0b132b] text-[#0b132b] text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            {panelOpen ? <PanelRightClose className="w-3.5 h-3.5 text-[#2832b1]" /> : <PanelRightOpen className="w-3.5 h-3.5 text-[#2832b1]" />}
            <span>{panelOpen ? "HIDE INSPECTOR" : "SHOW INSPECTOR"}</span>
          </button>

          <button
            type="button"
            onClick={startCreate}
            className="px-5 py-2 bg-[#2832b1] hover:bg-[#1b2282] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Register Premises</span>
          </button>
        </div>
      </section>

      {actionError && (
        <div className="p-3.5 border border-rose-200 bg-rose-50 text-xs text-rose-700 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
          <span className="font-medium">{actionError}</span>
        </div>
      )}

      {/* 2. Corridor Navigation Chips */}
      <section className="flex items-center gap-1.5 flex-wrap">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#5a6a85] mr-2">
          CORRIDOR JUMP:
        </span>
        <button
          type="button"
          onClick={() => handleCorridorClick("")}
          className={`px-3 py-1 text-[11px] font-mono font-bold border transition-colors cursor-pointer ${
            !localityFilter
              ? "bg-[#0b132b] text-white border-[#0b132b]"
              : "bg-white text-[#5a6a85] border-[#e2e8f0] hover:border-[#0b132b]"
          }`}
        >
          ALL BENGALURU
        </button>
        {CORRIDOR_PRESETS.map((p) => {
          const active = localityFilter.toLowerCase() === p.name.toLowerCase();
          return (
            <button
              key={p.name}
              type="button"
              onClick={() => handleCorridorClick(p.name)}
              className={`px-3 py-1 text-[11px] font-medium border transition-colors cursor-pointer ${
                active
                  ? "bg-[#e17942] text-white border-[#e17942] font-bold"
                  : "bg-white text-[#5a6a85] border-[#e2e8f0] hover:border-[#e17942]"
              }`}
            >
              {p.name}
            </button>
          );
        })}
      </section>

      {/* 3. Full-Bleed Map + Synchronized Directory Workbench */}
      <section className="bg-white border border-[#e2e8f0] grid grid-cols-1 lg:grid-cols-12 lg:h-[680px] divide-y lg:divide-y-0 lg:divide-x divide-[#e2e8f0] overflow-hidden">
        {/* Left (4 Cols): Synchronized Office Directory Rail */}
        <div className="lg:col-span-4 flex flex-col h-full overflow-hidden">
          {/* Embedded Search & Company Filter */}
          <form onSubmit={handleFilterSubmit} className="p-4 border-b border-[#e2e8f0] space-y-3 bg-[#f8f9fd]/60 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#2832b1] absolute left-0 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter locality (Indiranagar, ORR...)"
                value={localityFilter}
                onChange={(e) => setLocalityFilter(e.target.value)}
                className="w-full bg-transparent border-b border-[#e2e8f0] focus:border-[#2832b1] pl-6 pr-12 py-1.5 text-xs text-[#0b132b] placeholder-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                className="absolute right-0 top-1/2 -translate-y-1/2 font-mono text-[10px] font-bold text-[#2832b1] hover:underline cursor-pointer"
              >
                GO
              </button>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={companyFilter}
                onChange={(e) => {
                  setCompanyFilter(e.target.value);
                  setPage(1);
                }}
                className="flex-1 bg-white border border-[#e2e8f0] px-2.5 py-1.5 text-xs text-[#0b132b] font-medium focus:border-[#2832b1] focus:outline-none"
              >
                <option value="all">All Startups ({companies.length})</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-2.5 py-1.5 border border-[#e2e8f0] bg-white text-[10px] font-mono font-bold text-[#e17942] hover:bg-[#fff3ec] cursor-pointer"
                >
                  RESET
                </button>
              )}
            </div>
          </form>

          {/* Scrollable Synchronized Office List */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#e8ecf4]">
            {loading ? (
              <div className="py-20 text-center text-[#5a6a85] space-y-2">
                <Loader2 className="w-5 h-5 animate-spin text-[#2832b1] mx-auto" />
                <div className="font-mono text-[10px] uppercase">Loading Coordinates...</div>
              </div>
            ) : offices.length === 0 ? (
              <div className="py-16 px-6 text-center space-y-2">
                <MapPin className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-[#0b132b]">No Physical Nodes Matched</p>
                <p className="text-[11px] text-[#5a6a85]">Clear corridor or company filters to inspect mapped nodes.</p>
              </div>
            ) : (
              offices.map((office) => {
                const compName =
                  office.company_name ||
                  companies.find((c) => c.id === office.company_id)?.name ||
                  `Company #${office.company_id}`;
                const isSelected = selectedOffice?.id === office.id;

                return (
                  <div
                    key={office.id}
                    onClick={() => {
                      setSelectedOfficeId(office.id);
                      setPanelMode("inspect");
                      setPanelOpen(true);
                    }}
                    className={`px-4 py-3.5 cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-[#eef1ff]/65 border-l-4 border-l-[#2832b1]"
                        : "hover:bg-[#f8f9fd]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-extrabold text-[#0b132b] truncate">
                            {compName}
                          </span>
                          {office.is_headquarters && (
                            <span className="px-1.5 py-0.2 bg-[#e17942] text-white font-mono text-[9px] font-bold uppercase">
                              HQ
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-[#2832b1] font-semibold mt-0.5">
                          {office.locality || "Bengaluru"}
                          {office.postal_code && (
                            <span className="text-[#5a6a85] font-normal ml-1.5">· {office.postal_code}</span>
                          )}
                        </div>
                        {office.name && (
                          <div className="text-[11px] text-[#5a6a85] truncate mt-0.5">{office.name}</div>
                        )}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400 text-right shrink-0">
                        {office.latitude != null ? office.latitude.toFixed(3) : "—"}
                        <br />
                        {office.longitude != null ? office.longitude.toFixed(3) : "—"}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Bottom Pagination Strip */}
          <div className="px-4 py-2.5 border-t border-[#e2e8f0] bg-[#f8f9fd] flex items-center justify-between text-[11px] font-mono text-[#5a6a85] shrink-0">
            <span>
              PG {page}/{totalPages} ({total})
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2 py-1 border border-[#e2e8f0] bg-white hover:border-[#2832b1] disabled:opacity-40 text-[#0b132b] cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5 inline" />
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2 py-1 border border-[#e2e8f0] bg-white hover:border-[#2832b1] disabled:opacity-40 text-[#0b132b] cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5 inline" />
              </button>
            </div>
          </div>
        </div>

        {/* Right (8 Cols): Interactive Spatial Map + Overlapping Contextual Inspector/Editor */}
        <div className="lg:col-span-8 relative h-[560px] lg:h-full">
          <OfficeMap
            offices={offices}
            selectedOfficeId={selectedOfficeId}
            onSelectOffice={(off) => {
              setSelectedOfficeId(off.id);
              setPanelMode("inspect");
              setPanelOpen(true);
            }}
          />

          {/* Overlapping Spatial Panel (Inspect / Create / Edit / Delete Inline) */}
          {panelOpen && (
            <div className="absolute top-3 right-3 bottom-3 w-[calc(100%-1.5rem)] sm:w-[370px] z-[500] bg-white/95 backdrop-blur-md border border-[#0b132b]/15 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
              {/* Panel Top Bar */}
              <div className="px-4 py-3 border-b border-[#e2e8f0] bg-[#f8f9fd] flex items-center justify-between shrink-0">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#2832b1]">
                  {panelMode === "create"
                    ? "NEW SPATIAL NODE"
                    : panelMode === "edit"
                    ? `EDIT NODE #${editingOffice?.id}`
                    : panelMode === "delete"
                    ? "CONFIRM REMOVAL"
                    : selectedOffice
                    ? `SPATIAL INSPECTOR // #${selectedOffice.id}`
                    : "SPATIAL INSPECTOR"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (panelMode !== "inspect") {
                      setPanelMode("inspect");
                    } else {
                      setPanelOpen(false);
                    }
                  }}
                  className="p-1 text-[#5a6a85] hover:text-[#0b132b] cursor-pointer"
                  title={panelMode !== "inspect" ? "Back to inspector" : "Collapse panel"}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Panel Body */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {(panelMode === "create" || panelMode === "edit") ? (
                  <form onSubmit={handleSave} className="space-y-3.5 text-xs">
                    {formError && (
                      <div className="p-2.5 border border-rose-200 bg-rose-50 text-rose-700 text-[11px] font-medium">
                        {formError}
                      </div>
                    )}

                    <div className="space-y-1">
                      <label className="font-mono text-[10px] font-bold uppercase text-[#5a6a85] block">
                        Company *
                      </label>
                      <select
                        value={formCompanyId}
                        required
                        onChange={(e) => setFormCompanyId(Number(e.target.value))}
                        className="w-full border border-[#e2e8f0] bg-white px-2.5 py-2 text-xs text-[#0b132b] font-semibold focus:border-[#2832b1] focus:outline-none"
                      >
                        <option value="" disabled>Select Company</option>
                        {companies.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-mono text-[10px] font-bold uppercase text-[#5a6a85] block">
                        Office Label / Tag
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Koramangala Hub, Block 4"
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        className="w-full border border-[#e2e8f0] bg-white px-2.5 py-2 text-xs text-[#0b132b] focus:border-[#2832b1] focus:outline-none"
                      />
                    </div>

                    <label className="flex items-center gap-2 p-2.5 border border-[#e2e8f0] bg-[#f8f9fd] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formIsHeadquarters}
                        onChange={(e) => setFormIsHeadquarters(e.target.checked)}
                        className="h-3.5 w-3.5 text-[#e17942] focus:ring-[#e17942]"
                      />
                      <span className="text-[11px] font-bold text-[#0b132b]">
                        Corporate Headquarters (HQ)
                      </span>
                    </label>

                    <div className="space-y-1">
                      <span className="font-mono text-[10px] font-bold uppercase text-[#5a6a85] block">
                        Corridor Coordinate Preset
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {CORRIDOR_PRESETS.map((cp) => (
                          <button
                            key={cp.name}
                            type="button"
                            onClick={() => applyPreset(cp)}
                            className="px-2 py-0.5 border border-[#e2e8f0] bg-[#f8f9fd] hover:border-[#2832b1] hover:text-[#2832b1] text-[10px] font-mono cursor-pointer"
                          >
                            {cp.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="font-mono text-[10px] font-bold uppercase text-[#5a6a85] block">
                          Locality *
                        </label>
                        <input
                          type="text"
                          required
                          value={formLocality}
                          onChange={(e) => setFormLocality(e.target.value)}
                          className="w-full border border-[#e2e8f0] bg-white px-2.5 py-1.5 text-xs text-[#0b132b] focus:border-[#2832b1] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-mono text-[10px] font-bold uppercase text-[#5a6a85] block">
                          PIN Code
                        </label>
                        <input
                          type="text"
                          value={formPostalCode}
                          onChange={(e) => setFormPostalCode(e.target.value)}
                          className="w-full border border-[#e2e8f0] bg-white px-2.5 py-1.5 text-xs font-mono text-[#0b132b] focus:border-[#2832b1] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="font-mono text-[10px] font-bold uppercase text-[#5a6a85] block">
                        Street / Tech Park Address
                      </label>
                      <textarea
                        rows={2}
                        value={formAddress}
                        onChange={(e) => setFormAddress(e.target.value)}
                        className="w-full border border-[#e2e8f0] bg-white px-2.5 py-1.5 text-xs text-[#0b132b] focus:border-[#2832b1] focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="font-mono text-[10px] font-bold uppercase text-[#5a6a85] block">
                          Lat (12.70–13.25)
                        </label>
                        <input
                          type="number"
                          step="0.0001"
                          value={formLatitude}
                          onChange={(e) => setFormLatitude(e.target.value === "" ? "" : Number(e.target.value))}
                          className="w-full border border-[#e2e8f0] bg-white px-2.5 py-1.5 text-xs font-mono text-[#0b132b] focus:border-[#2832b1] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-mono text-[10px] font-bold uppercase text-[#5a6a85] block">
                          Lng (77.35–77.85)
                        </label>
                        <input
                          type="number"
                          step="0.0001"
                          value={formLongitude}
                          onChange={(e) => setFormLongitude(e.target.value === "" ? "" : Number(e.target.value))}
                          className="w-full border border-[#e2e8f0] bg-white px-2.5 py-1.5 text-xs font-mono text-[#0b132b] focus:border-[#2832b1] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="pt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPanelMode("inspect")}
                        className="px-3 py-2 border border-[#e2e8f0] bg-white text-xs font-semibold text-[#5a6a85] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={formSaving}
                        className="flex-1 py-2 bg-[#2832b1] hover:bg-[#1b2282] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {formSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>{panelMode === "edit" ? "Save Coordinates" : "Save Location"}</span>
                      </button>
                    </div>
                  </form>
                ) : panelMode === "delete" && selectedOffice ? (
                  <div className="space-y-4">
                    <div className="p-3 border border-rose-200 bg-rose-50 text-xs text-rose-800 space-y-1">
                      <div className="font-bold">Remove Premises in {selectedOffice.locality || "Bengaluru"}?</div>
                      <p className="text-[11px] leading-relaxed">
                        This detaches coordinates from the Bengaluru spatial grid.
                      </p>
                    </div>

                    <label className="flex items-start gap-2 p-3 border border-[#e2e8f0] bg-[#f8f9fd] text-[11px] text-[#0b132b] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={forceDelete}
                        onChange={(e) => setForceDelete(e.target.checked)}
                        className="mt-0.5 text-rose-600 focus:ring-rose-500"
                      />
                      <span>
                        <strong>Force remove:</strong> Remove office association even if active jobs are linked to this premises.
                      </span>
                    </label>

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPanelMode("inspect");
                          setForceDelete(false);
                        }}
                        className="px-3 py-2 border border-[#e2e8f0] bg-white text-xs font-semibold text-[#5a6a85] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={confirmDelete}
                        className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>Confirm Delete</span>
                      </button>
                    </div>
                  </div>
                ) : selectedOffice ? (
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 bg-[#eef1ff] text-[#2832b1] font-mono text-[10px] font-bold uppercase">
                          {selectedOffice.locality || "Bengaluru"}
                        </span>
                        {selectedOffice.is_headquarters && (
                          <span className="px-2 py-0.5 bg-[#e17942] text-white font-mono text-[10px] font-bold uppercase">
                            Corporate HQ
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg font-black text-[#0b132b] leading-snug">
                        {selectedOffice.company_name ||
                          companies.find((c) => c.id === selectedOffice.company_id)?.name ||
                          `Company #${selectedOffice.company_id}`}
                      </h3>
                      {selectedOffice.name && (
                        <p className="text-xs font-semibold text-[#5a6a85] mt-0.5">{selectedOffice.name}</p>
                      )}
                    </div>

                    <div className="border border-[#e2e8f0] divide-y divide-[#e8ecf4] text-xs bg-[#f8f9fd]/50">
                      <div className="p-3">
                        <span className="font-mono text-[10px] uppercase text-[#5a6a85] block">Address</span>
                        <span className="text-[#0b132b] leading-relaxed mt-0.5 block">
                          {selectedOffice.address || "Address not specified"}
                        </span>
                      </div>
                      <div className="p-3 flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase text-[#5a6a85]">Coordinates</span>
                        <span className="font-mono font-bold text-[#2832b1]">
                          {selectedOffice.latitude != null ? selectedOffice.latitude.toFixed(4) : "—"},{" "}
                          {selectedOffice.longitude != null ? selectedOffice.longitude.toFixed(4) : "—"}
                        </span>
                      </div>
                      <div className="p-3 flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase text-[#5a6a85]">Postal Code</span>
                        <span className="font-mono font-bold text-[#0b132b]">
                          {selectedOffice.postal_code || "560xxx"}
                        </span>
                      </div>
                    </div>

                    {selectedOffice.latitude != null && selectedOffice.longitude != null && (
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${selectedOffice.latitude}&mlon=${selectedOffice.longitude}#map=16/${selectedOffice.latitude}/${selectedOffice.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2 px-3 border border-[#e2e8f0] hover:border-[#2832b1] bg-white text-xs font-mono font-bold text-[#0b132b] flex items-center justify-between transition-colors"
                      >
                        <span>OPENSTREETMAP</span>
                        <ExternalLink className="w-3.5 h-3.5 text-[#2832b1]" />
                      </a>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#e2e8f0]">
                      <button
                        type="button"
                        onClick={() => startEdit(selectedOffice)}
                        className="py-2 px-3 bg-[#2832b1] hover:bg-[#1b2282] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Inline</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setForceDelete(false);
                          setPanelMode("delete");
                        }}
                        className="py-2 px-3 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="py-12 text-center text-[#5a6a85] text-xs">
                    Click any office pin on the map or select an entry from the directory rail.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
