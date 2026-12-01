"use client";

import React, { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { OfficeResponse } from "@/types/api";

interface OfficeMapProps {
  offices: (OfficeResponse & { company_name?: string | null })[];
  selectedOfficeId: number | null;
  onSelectOffice: (office: OfficeResponse & { company_name?: string | null }) => void;
}

const BENGALURU_CENTER: [number, number] = [12.9716, 77.5946];

function createPinIcon(isHq: boolean, isSelected: boolean, name: string) {
  const bg = isHq
    ? "background: linear-gradient(135deg, #E17942 0%, #C4551D 100%);"
    : "background: linear-gradient(135deg, #2832B1 0%, #1A227E 100%);";
  const border = isSelected ? "border: 2.5px solid #FFFFFF; box-shadow: 0 0 0 3px #2832B1, 0 8px 16px rgba(11, 19, 43, 0.35);" : "border: 2px solid #FFFFFF; box-shadow: 0 4px 10px rgba(11, 19, 43, 0.2);";
  const scale = isSelected ? "transform: scale(1.15);" : "";
  const initial = (name || "O").slice(0, 2).toUpperCase();

  const html = `
    <div style="position: relative; cursor: pointer; transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1); ${scale}">
      <div style="width: 32px; height: 32px; border-radius: 10px; ${bg} ${border} display: flex; align-items: center; justify-content: center; color: #FFFFFF; font-weight: 700; font-size: 11px; letter-spacing: -0.02em;">
        ${initial}
      </div>
      ${isHq ? `<span style="position: absolute; top: -6px; right: -6px; background: #0B132B; color: #E17942; border: 1.5px solid #FFFFFF; font-size: 8px; font-weight: 800; padding: 1px 4px; border-radius: 6px; box-shadow: 0 2px 4px rgba(0,0,0,0.15);">HQ</span>` : ""}
      <div style="position: absolute; bottom: -3px; left: 50%; transform: translateX(-50%); width: 4px; height: 4px; border-radius: 50%; background: ${isHq ? "#E17942" : "#2832B1"};"></div>
    </div>
  `;

  return L.divIcon({
    html,
    className: "prabisha-map-pin",
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32],
  });
}

function MapFlyTo({
  selectedOffice,
}: {
  selectedOffice?: OfficeResponse & { company_name?: string | null };
}) {
  const map = useMap();

  useEffect(() => {
    if (selectedOffice?.latitude && selectedOffice?.longitude) {
      map.flyTo([selectedOffice.latitude, selectedOffice.longitude], 15, {
        duration: 0.8,
      });
    }
  }, [map, selectedOffice]);

  return null;
}

type MappableOffice = OfficeResponse & { company_name?: string | null; latitude: number; longitude: number };

export default function OfficeMap({
  offices,
  selectedOfficeId,
  onSelectOffice,
}: OfficeMapProps) {
  const selectedOffice = offices.find((o) => o.id === selectedOfficeId);
  const validOffices: MappableOffice[] = offices.filter(
    (o): o is MappableOffice =>
      typeof o.latitude === "number" &&
      typeof o.longitude === "number" &&
      !isNaN(o.latitude) &&
      !isNaN(o.longitude) &&
      o.latitude >= 12.7 &&
      o.latitude <= 13.25 &&
      o.longitude >= 77.35 &&
      o.longitude <= 77.85
  );

  return (
    <div className="relative w-full h-full min-h-[480px] overflow-hidden bg-[#f8f9fd]">
      <MapContainer
        center={
          selectedOffice?.latitude && selectedOffice?.longitude
            ? [selectedOffice.latitude, selectedOffice.longitude]
            : BENGALURU_CENTER
        }
        zoom={12}
        scrollWheelZoom={true}
        className="w-full h-full min-h-[480px]"
        style={{ zIndex: 1 }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          maxZoom={19}
        />
        <MapFlyTo selectedOffice={selectedOffice} />

        {validOffices.map((office) => {
          const isSelected = office.id === selectedOfficeId;
          const label = office.company_name || office.name || "Office";
          return (
            <Marker
              key={office.id}
              position={[office.latitude, office.longitude]}
              icon={createPinIcon(Boolean(office.is_headquarters), isSelected, label)}
              eventHandlers={{
                click: () => onSelectOffice(office),
              }}
            >
              <Popup className="prabisha-popup">
                <div className="p-1 space-y-2 max-w-xs text-slate-900">
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-1.5">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#2832B1]">
                        {office.locality || "Bengaluru Corridor"}
                      </div>
                      <h4 className="font-bold text-sm text-[#0B132B] leading-snug">
                        {office.company_name || "Startup Office"}
                      </h4>
                    </div>
                    {office.is_headquarters && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#E17942]/10 text-[#DE6A2C] border border-[#E17942]/30">
                        HQ
                      </span>
                    )}
                  </div>

                  {office.name && (
                    <p className="text-xs font-medium text-slate-700">
                      {office.name}
                    </p>
                  )}

                  {office.address && (
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      {office.address}
                    </p>
                  )}

                  <div className="pt-1 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span>
                      {office.latitude.toFixed(4)}, {office.longitude.toFixed(4)}
                    </span>
                    {office.postal_code && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                        PIN {office.postal_code}
                      </span>
                    )}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Floating Spatial Overlay Banner */}
      <div className="absolute top-3 left-3 z-[400] pointer-events-none">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/95 backdrop-blur-md border border-[#e2e8f0] shadow-sm">
          <div className="w-2 h-2 rounded-full bg-[#e17942] animate-pulse" />
          <span className="text-[10px] font-mono font-bold text-[#0b132b] uppercase tracking-widest">
            Bengaluru Spatial Grid
          </span>
          <span className="text-[10px] text-[#5a6a85] font-mono border-l border-[#e2e8f0] pl-2">
            {validOffices.length} MAPPED HUBS
          </span>
        </div>
      </div>
    </div>
  );
}
