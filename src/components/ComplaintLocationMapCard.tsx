import React, { useState, useEffect } from "react";
import {
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  useMap,
} from "@vis.gl/react-google-maps";
import { CivicIssue } from "../types";
import { reverseGeocodeCoords } from "../utils/reverseGeocode";

interface ComplaintLocationMapCardProps {
  issue: CivicIssue;
}

const RecenterHelper: React.FC<{ lat: number; lng: number; trigger: number }> = ({
  lat,
  lng,
  trigger,
}) => {
  const map = useMap();

  useEffect(() => {
    if (!map || trigger === 0) return;
    map.panTo({ lat, lng });
    map.setZoom(17);
  }, [map, lat, lng, trigger]);

  return null;
};

export const ComplaintLocationMapCard: React.FC<ComplaintLocationMapCardProps> = ({
  issue,
}) => {
  const lat = Number.isFinite(issue.lat) && issue.lat !== 0 ? issue.lat : 13.0827;
  const lng = Number.isFinite(issue.lng) && issue.lng !== 0 ? issue.lng : 80.2707;

  const [mapTypeId, setMapTypeId] = useState<"roadmap" | "satellite" | "hybrid">("hybrid");
  const [recenterTrigger, setRecenterTrigger] = useState(0);
  const [exactAddress, setExactAddress] = useState<string | null>(null);
  const [plusCode, setPlusCode] = useState<string | null>(null);
  const [isLoadingAddr, setIsLoadingAddr] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setExactAddress(null);
    setPlusCode(null);
    setIsLoadingAddr(true);

    reverseGeocodeCoords(lat, lng).then((res) => {
      if (!active) return;
      setIsLoadingAddr(false);
      if (res && res.formattedAddress && !res.isFallback) {
        setExactAddress(res.formattedAddress);
        setPlusCode(res.plusCode || null);
      }
    });

    return () => {
      active = false;
    };
  }, [lat, lng, issue.id]);

  const pinColors =
    issue.priority === "CRITICAL" || issue.priority === "EMERGENCY"
      ? { bg: "#ef4444", border: "#7f1d1d" }
      : issue.priority === "HIGH"
      ? { bg: "#f97316", border: "#7c2d12" }
      : { bg: "#3b82f6", border: "#1e3a8a" };

  const handleCopyCoords = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`${lat.toFixed(6)}, ${lng.toFixed(6)}`).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    <div className="mb-5 rounded-2xl overflow-hidden border border-orange-500/35 bg-[#0a101f] shadow-xl">
      {/* Header Bar */}
      <div className="p-3 sm:p-3.5 bg-gradient-to-r from-orange-500/15 via-slate-900/90 to-blue-500/10 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 shrink-0">
            <span className="material-symbols-outlined text-lg">pin_drop</span>
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
              <span>Exact Complaint Location (Google Maps)</span>
            </h4>
            <p className="text-[10px] text-white/60 truncate">
              புகார் பதிவு செய்யப்பட்ட துல்லிய இடம்
            </p>
          </div>
        </div>

        {/* Map View Toggle */}
        <div className="flex items-center gap-1 bg-black/60 p-1 rounded-xl border border-white/10 shrink-0">
          {(["roadmap", "satellite", "hybrid"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setMapTypeId(mode)}
              className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                mapTypeId === mode
                  ? "bg-orange-500 text-black"
                  : "text-white/60 hover:text-white"
              }`}
            >
              {mode === "roadmap" ? "Map" : mode === "satellite" ? "Sat" : "Hybrid"}
            </button>
          ))}
        </div>
      </div>

      {/* Live Google Map Canvas (Explicit Height - CF2) */}
      <div className="relative w-full h-52 sm:h-60 bg-[#080d1a]">
        <GoogleMap
          mapId={import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || undefined}
          internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
          defaultCenter={{ lat, lng }}
          defaultZoom={17}
          mapTypeId={mapTypeId}
          gestureHandling="cooperative"
          streetViewControl={true}
          fullscreenControl={false}
          mapTypeControl={false}
          className="w-full h-full"
        >
          <RecenterHelper lat={lat} lng={lng} trigger={recenterTrigger} />
          <AdvancedMarker
            position={{ lat, lng }}
            title={`Complaint #${issue.ticketId || issue.id}: ${issue.title}`}
          >
            <Pin
              background={pinColors.bg}
              borderColor={pinColors.border}
              glyphColor="#ffffff"
              scale={1.3}
            />
          </AdvancedMarker>
        </GoogleMap>

        {/* Recenter Floating Button */}
        <button
          type="button"
          onClick={() => setRecenterTrigger((c) => c + 1)}
          title="Recenter on exact complaint pin"
          className="absolute bottom-3 left-3 z-10 bg-black/85 hover:bg-orange-500 hover:text-black text-white px-2.5 py-1.5 rounded-xl border border-white/20 text-[10px] font-bold flex items-center gap-1 shadow-lg transition-colors cursor-pointer backdrop-blur-md"
        >
          <span className="material-symbols-outlined text-sm">my_location</span>
          <span>Recenter Pin</span>
        </button>
      </div>

      {/* Exact Coordinates, Reverse-Geocoded Address & Navigation Links */}
      <div className="p-3.5 space-y-2.5 bg-black/40">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">verified_user</span>
              Verified Street Address
            </span>
            <button
              type="button"
              onClick={handleCopyCoords}
              className="text-[10px] font-mono font-bold text-white/75 hover:text-orange-400 bg-white/5 px-2 py-0.5 rounded-md border border-white/10 flex items-center gap-1 cursor-pointer"
              title="Copy exact GPS coordinates"
            >
              <span>
                {lat.toFixed(5)}°N, {lng.toFixed(5)}°E
              </span>
              <span className="material-symbols-outlined text-xs">
                {copied ? "check" : "content_copy"}
              </span>
            </button>
          </div>

          <p className="text-xs font-semibold text-white leading-snug">
            {isLoadingAddr
              ? issue.locationName
              : exactAddress || issue.locationName}
          </p>

          {plusCode && (
            <p className="text-[10px] text-white/50 font-mono">
              Google Plus Code: {plusCode}
            </p>
          )}
        </div>

        {/* Direct Google Maps & Turn-by-Turn Navigation Links */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-w-[140px] bg-white/10 hover:bg-white/15 text-white text-[11px] font-bold px-3 py-2 rounded-xl border border-white/15 flex items-center justify-center gap-1.5 transition-colors"
          >
            <span className="material-symbols-outlined text-sm text-orange-400">map</span>
            <span>Open in Google Maps</span>
          </a>

          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-w-[140px] bg-orange-500 hover:bg-orange-400 text-black text-[11px] font-black px-3 py-2 rounded-xl flex items-center justify-center gap-1.5 shadow-md transition-colors"
          >
            <span className="material-symbols-outlined text-sm">directions</span>
            <span>Navigate to Spot</span>
          </a>
        </div>
      </div>
    </div>
  );
};
