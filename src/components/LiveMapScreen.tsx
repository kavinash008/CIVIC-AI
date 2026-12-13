import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useMapsLibrary,
  useAdvancedMarkerRef,
} from "@vis.gl/react-google-maps";
import { CivicIssue, NavigationTab } from "../types";
import { TamilNaduMapPicker } from "./TamilNaduMapPicker";
import { SLACountdownBadge } from "./SLACountdownBadge";
import { useAutocompleteSuggestions } from "../hooks/useAutocompleteSuggestions";

interface LiveMapScreenProps {
  issues: CivicIssue[];
  onSelectIssue: (issue: CivicIssue) => void;
  onNavigate: (tab: NavigationTab) => void;
  onPinLocationForReport?: (loc: { lat: number; lng: number; locationName: string }) => void;
}

type GoogleMapType = "roadmap" | "satellite" | "hybrid";

// Chennai / Tamil Nadu default focus
const DEFAULT_CENTER = { lat: 13.0674, lng: 80.2376 };

function getPinStyle(priority: string, isSelected: boolean) {
  switch (priority) {
    case "EMERGENCY":
    case "CRITICAL":
      return {
        background: "#ef4444",
        borderColor: isSelected ? "#ffffff" : "#7f1d1d",
        glyphColor: "#ffffff",
      };
    case "HIGH":
      return {
        background: "#f97316",
        borderColor: isSelected ? "#ffffff" : "#7c2d12",
        glyphColor: "#ffffff",
      };
    case "MEDIUM":
      return {
        background: "#3b82f6",
        borderColor: isSelected ? "#ffffff" : "#1e3a8a",
        glyphColor: "#ffffff",
      };
    default:
      return {
        background: "#10b981",
        borderColor: isSelected ? "#ffffff" : "#065f46",
        glyphColor: "#ffffff",
      };
  }
}

/** Single AdvancedMarker with anchored InfoWindow using useAdvancedMarkerRef. */
const ComplaintMapMarker: React.FC<{
  issue: CivicIssue;
  isSelected: boolean;
  showInfoWindow: boolean;
  onSelect: (issue: CivicIssue) => void;
  onCloseInfoWindow: () => void;
  onOpenDetails: (issue: CivicIssue) => void;
}> = ({
  issue,
  isSelected,
  showInfoWindow,
  onSelect,
  onCloseInfoWindow,
  onOpenDetails,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const lat = Number.isFinite(issue.lat) && issue.lat !== 0 ? issue.lat : DEFAULT_CENTER.lat;
  const lng = Number.isFinite(issue.lng) && issue.lng !== 0 ? issue.lng : DEFAULT_CENTER.lng;
  const pinStyle = getPinStyle(issue.priority, isSelected);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat, lng }}
        zIndex={isSelected ? 100 : issue.priority === "CRITICAL" || issue.priority === "EMERGENCY" ? 50 : 10}
        onClick={() => onSelect(issue)}
        title={`#${issue.ticketId || issue.id} — ${issue.title}`}
      >
        <Pin
          background={pinStyle.background}
          borderColor={pinStyle.borderColor}
          glyphColor={pinStyle.glyphColor}
          scale={isSelected ? 1.35 : 1.05}
        />
      </AdvancedMarker>

      {showInfoWindow && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={270}
          onCloseClick={onCloseInfoWindow}
        >
          <div className="p-1 text-slate-900 space-y-1.5 font-sans">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono font-bold bg-orange-100 text-orange-800 px-1.5 py-0.5 rounded">
                #{issue.ticketId || issue.id}
              </span>
              <span
                className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                  issue.priority === "CRITICAL" || issue.priority === "EMERGENCY"
                    ? "bg-red-100 text-red-700"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {issue.priority}
              </span>
            </div>

            <h4 className="text-xs font-extrabold text-slate-900 leading-snug">
              {issue.title}
            </h4>

            <p className="text-[11px] text-slate-600 leading-tight">
              📍 {issue.locationName}
            </p>

            <p className="text-[10px] font-mono text-slate-500">
              GPS: {lat.toFixed(5)}°N, {lng.toFixed(5)}°E
            </p>

            <div className="flex items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => onOpenDetails(issue)}
                className="flex-1 bg-orange-500 hover:bg-orange-600 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg cursor-pointer"
              >
                View Ticket
              </button>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-slate-800 hover:bg-slate-900 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg"
              >
                Directions
              </a>
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

/** Camera controller to handle pan/zoom commands and fit-all-markers cleanly. */
const MapCameraController: React.FC<{
  targetCenter: { lat: number; lng: number } | null;
  targetZoom: number;
  cameraTrigger: number;
  fitAllTrigger: number;
  issues: CivicIssue[];
}> = ({ targetCenter, targetZoom, cameraTrigger, fitAllTrigger, issues }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !targetCenter || cameraTrigger === 0) return;
    map.panTo(targetCenter);
    map.setZoom(targetZoom);
  }, [map, targetCenter?.lat, targetCenter?.lng, targetZoom, cameraTrigger]);

  useEffect(() => {
    if (!map || fitAllTrigger === 0) return;
    const valid = issues.filter(
      (i) => !i.isDeleted && Number.isFinite(i.lat) && Number.isFinite(i.lng) && i.lat !== 0 && i.lng !== 0
    );
    if (valid.length === 0) return;
    if (valid.length === 1) {
      map.panTo({ lat: valid[0].lat, lng: valid[0].lng });
      map.setZoom(16);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    valid.forEach((i) => bounds.extend({ lat: i.lat, lng: i.lng }));
    map.fitBounds(bounds, 60);
  }, [map, fitAllTrigger, issues]);

  return null;
};

export const LiveMapScreen: React.FC<LiveMapScreenProps> = ({
  issues,
  onSelectIssue,
  onNavigate,
  onPinLocationForReport,
}) => {
  const activeIssues = useMemo(() => issues.filter((i) => !i.isDeleted), [issues]);

  const [selectedIssue, setSelectedIssue] = useState<CivicIssue | null>(
    activeIssues.length > 0 ? activeIssues[0] : null
  );
  const [infoWindowOpen, setInfoWindowOpen] = useState<boolean>(false);
  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [mapTypeId, setMapTypeId] = useState<GoogleMapType>("hybrid");
  const [showMarkModal, setShowMarkModal] = useState<boolean>(false);
  const [pendingPin, setPendingPin] = useState<{ lat: number; lng: number; locationName: string }>({
    lat: 13.0827,
    lng: 80.2707,
    locationName: "Chennai City, Chennai District, Tamil Nadu",
  });

  // Camera state
  const [targetCenter, setTargetCenter] = useState<{ lat: number; lng: number } | null>(null);
  const [targetZoom, setTargetZoom] = useState<number>(15);
  const [cameraTrigger, setCameraTrigger] = useState<number>(0);
  const [fitAllTrigger, setFitAllTrigger] = useState<number>(0);

  // User live GPS marker
  const [userGpsPos, setUserGpsPos] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocatingUser, setIsLocatingUser] = useState<boolean>(false);

  // Places API (New) Search Bar
  const placesLib = useMapsLibrary("places");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showSearchDropdown, setShowSearchDropdown] = useState<boolean>(false);
  const { suggestions, isLoading: isSearching, error: searchError, retry, resetSession } =
    useAutocompleteSuggestions(searchQuery, ["in"]);

  const filteredIssues = useMemo(() => {
    return activeCategory === "ALL"
      ? activeIssues
      : activeIssues.filter((i) =>
          i.category.toLowerCase().includes(activeCategory.toLowerCase())
        );
  }, [activeIssues, activeCategory]);

  // Fit bounds once on initial load when issues arrive
  useEffect(() => {
    if (activeIssues.length > 0 && fitAllTrigger === 0) {
      setFitAllTrigger(1);
    }
  }, [activeIssues.length, fitAllTrigger]);

  const densityHotspots = useMemo(() => {
    const total = filteredIssues.length;
    const emergencyCount = filteredIssues.filter(
      (i) => i.priority === "EMERGENCY" || i.priority === "CRITICAL"
    ).length;
    const highCount = filteredIssues.filter((i) => i.priority === "HIGH").length;
    const avgPriority = total
      ? Math.round(
          filteredIssues.reduce((acc, i) => acc + (i.priorityScore || 0), 0) / total
        )
      : 0;

    return { total, emergencyCount, highCount, avgPriority };
  }, [filteredIssues]);

  const handleFocusIssue = useCallback((issue: CivicIssue) => {
    setSelectedIssue(issue);
    setInfoWindowOpen(true);
    if (Number.isFinite(issue.lat) && Number.isFinite(issue.lng) && issue.lat !== 0) {
      setTargetCenter({ lat: issue.lat, lng: issue.lng });
      setTargetZoom(17);
      setCameraTrigger((c) => c + 1);
    }
  }, []);

  const handleLocateMe = useCallback(() => {
    if (!("geolocation" in navigator)) return;
    setIsLocatingUser(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserGpsPos(coords);
        setTargetCenter(coords);
        setTargetZoom(16);
        setCameraTrigger((c) => c + 1);
        setIsLocatingUser(false);
      },
      () => {
        setIsLocatingUser(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  const handleSelectPlace = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      const place = suggestion.placePrediction.toPlace();
      try {
        await place.fetchFields({ fields: ["displayName", "formattedAddress", "location"] });
        if (place.location) {
          setTargetCenter({ lat: place.location.lat(), lng: place.location.lng() });
          setTargetZoom(16);
          setCameraTrigger((c) => c + 1);
          setSearchQuery(place.formattedAddress || place.displayName || suggestion.placePrediction.text.text);
          setShowSearchDropdown(false);
        }
        resetSession();
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("RESOURCE_EXHAUSTED") || msg.includes("429") || msg.includes("OVER_QUERY_LIMIT")) {
          window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
        }
        console.error("Place search error:", err);
      }
    },
    [placesLib, resetSession]
  );

  return (
    <main className="flex-1 pb-28 md:pb-12 max-w-[1440px] mx-auto w-full px-3 sm:px-6 pt-5 relative z-10">
      {/* Top Map Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
              <span className="material-symbols-outlined text-orange-400">map</span>
              <span>Live Google Maps Complaint Tracker</span>
            </h1>
            <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-widest flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
              Google Maps Live
            </span>
          </div>
          <p className="text-xs text-white/60 mt-0.5">
            புகார்கள் பதிவான துல்லிய இடங்களை Google Maps-ல் நேரடியாக பார்க்கவும் (Exact GPS locations & street-level view).
          </p>
        </div>

        {/* Map View Switcher & Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Map Type Switcher */}
          <div className="bg-black/60 p-1 rounded-2xl border border-white/10 flex items-center gap-1">
            {(["roadmap", "satellite", "hybrid"] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setMapTypeId(type)}
                className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer ${
                  mapTypeId === type
                    ? "bg-orange-500 text-black shadow-lg"
                    : "text-white/60 hover:text-white"
                }`}
              >
                <span className="material-symbols-outlined text-sm">
                  {type === "roadmap" ? "map" : type === "satellite" ? "satellite_alt" : "layers"}
                </span>
                <span>{type === "roadmap" ? "Road" : type === "satellite" ? "Satellite" : "Hybrid"}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowMarkModal(true)}
            className="bg-orange-500 text-black font-extrabold text-[10px] uppercase tracking-wider px-3.5 py-2 rounded-xl shadow-[0_0_16px_rgba(249,115,22,0.45)] hover:bg-orange-400 flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">add_location_alt</span>
            <span>Pin Complaint</span>
          </button>
        </div>
      </div>

      {/* Places Search Bar + Category Filters */}
      <div className="flex flex-col md:flex-row gap-2.5 mb-4">
        {/* Google Places Autocomplete Search */}
        <div className="relative flex-1 min-w-0">
          <span className="material-symbols-outlined text-orange-400 text-lg absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setShowSearchDropdown(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowSearchDropdown(true);
            }}
            placeholder="Search street, area, or city on Google Maps (எ.கா: Anna Nagar, Koyambedu, Madurai)..."
            className="w-full glass-input rounded-2xl pl-10 pr-9 py-2.5 text-xs text-white placeholder-white/40 focus:outline-none focus:border-orange-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                resetSession();
                setShowSearchDropdown(false);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white p-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          )}

          {showSearchDropdown && (suggestions.length > 0 || isSearching || searchError) && (
            <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-[#0d1322] border border-orange-500/35 rounded-2xl shadow-2xl overflow-hidden max-h-60 overflow-y-auto">
              {isSearching && (
                <div className="px-4 py-3 text-xs text-white/60 flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm animate-spin text-orange-400">
                    sync
                  </span>
                  <span>Searching Google Places...</span>
                </div>
              )}
              {searchError && !isSearching && (
                <div className="px-4 py-3 text-xs text-amber-300 flex items-center justify-between">
                  <span>Search unavailable right now.</span>
                  <button type="button" onClick={retry} className="text-orange-400 font-bold underline cursor-pointer">
                    Retry
                  </button>
                </div>
              )}
              {!isSearching &&
                suggestions.map((suggestion) => {
                  const pred = suggestion.placePrediction;
                  if (!pred) return null;
                  return (
                    <button
                      key={pred.placeId || pred.text.text}
                      type="button"
                      onClick={() => void handleSelectPlace(suggestion)}
                      className="w-full text-left px-4 py-2.5 text-xs text-white/90 hover:bg-orange-500/15 border-b border-white/5 last:border-b-0 flex items-center gap-2.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-orange-400 text-base shrink-0">
                        location_on
                      </span>
                      <span className="truncate">{pred.text.text}</span>
                    </button>
                  );
                })}
            </div>
          )}
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {["ALL", "Road", "Water", "Garbage", "Light", "Drainage"].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-2 rounded-xl text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                activeCategory === cat
                  ? "bg-orange-500 text-black shadow-[0_0_12px_rgba(249,115,22,0.4)]"
                  : "bg-white/5 text-white/70 hover:bg-white/10 hover:text-white border border-white/10"
              }`}
            >
              {cat === "ALL" ? `All (${activeIssues.length})` : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Google Map Stage + Quick Ticket List Sidebar on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Interactive Google Map Canvas */}
        <div className="lg:col-span-8 relative w-full h-[460px] sm:h-[580px] rounded-3xl overflow-hidden border border-white/15 shadow-2xl bg-[#080d1a]">
          <GoogleMap
            mapId={import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || undefined}
            internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
            defaultCenter={DEFAULT_CENTER}
            defaultZoom={12}
            mapTypeId={mapTypeId}
            gestureHandling="greedy"
            streetViewControl={true}
            fullscreenControl={false}
            mapTypeControl={false}
            className="w-full h-full"
          >
            <MapCameraController
              targetCenter={targetCenter}
              targetZoom={targetZoom}
              cameraTrigger={cameraTrigger}
              fitAllTrigger={fitAllTrigger}
              issues={filteredIssues}
            />

            {/* Complaint Markers at Exact Real-World Coordinates */}
            {filteredIssues.map((issue) => (
              <ComplaintMapMarker
                key={issue.id}
                issue={issue}
                isSelected={selectedIssue?.id === issue.id}
                showInfoWindow={infoWindowOpen && selectedIssue?.id === issue.id}
                onSelect={handleFocusIssue}
                onCloseInfoWindow={() => setInfoWindowOpen(false)}
                onOpenDetails={onSelectIssue}
              />
            ))}

            {/* User Current GPS Marker */}
            {userGpsPos && (
              <AdvancedMarker position={userGpsPos} title="Your Exact Live GPS Location" zIndex={200}>
                <div className="relative flex items-center justify-center">
                  <div className="w-8 h-8 rounded-full bg-blue-500/30 animate-ping absolute"></div>
                  <div className="w-4 h-4 rounded-full bg-blue-500 border-2 border-white shadow-lg"></div>
                </div>
              </AdvancedMarker>
            )}
          </GoogleMap>

          {/* Top Floating Map Controls */}
          <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFitAllTrigger((c) => c + 1)}
              className="bg-black/80 hover:bg-orange-500 hover:text-black text-white px-3 py-1.5 rounded-xl border border-white/15 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-lg backdrop-blur-md cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-sm">fit_screen</span>
              <span>Fit All ({filteredIssues.length})</span>
            </button>

            <button
              type="button"
              onClick={handleLocateMe}
              disabled={isLocatingUser}
              className="bg-black/80 hover:bg-blue-500 text-white px-3 py-1.5 rounded-xl border border-white/15 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-lg backdrop-blur-md cursor-pointer transition-colors disabled:opacity-60"
            >
              <span className={`material-symbols-outlined text-sm ${isLocatingUser ? "animate-spin" : ""}`}>
                {isLocatingUser ? "sync" : "my_location"}
              </span>
              <span>My GPS</span>
            </button>
          </div>

          {/* Priority Pin Color Legend */}
          <div className="absolute top-3 right-3 z-20 bg-black/80 backdrop-blur-md px-3 py-2 rounded-2xl border border-white/15 hidden sm:flex items-center gap-3 text-[10px] font-bold">
            <span className="flex items-center gap-1 text-red-400">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>Critical
            </span>
            <span className="flex items-center gap-1 text-orange-400">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500"></span>High
            </span>
            <span className="flex items-center gap-1 text-blue-400">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>Medium
            </span>
          </div>

          {/* Selected Issue Floating Card (Bottom of Map) */}
          {selectedIssue && (
            <div className="absolute bottom-3 left-3 right-3 sm:max-w-md z-20 bg-[#0b1120]/95 backdrop-blur-xl p-4 rounded-2xl shadow-2xl border border-orange-500/35">
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-mono font-black text-orange-400">
                      #{selectedIssue.ticketId || selectedIssue.id}
                    </span>
                    <span className="text-[10px] text-white/50">• {selectedIssue.category}</span>
                  </div>
                  <h3 className="text-sm font-extrabold text-white line-clamp-1">
                    {selectedIssue.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIssue(null);
                    setInfoWindowOpen(false);
                  }}
                  className="text-white/40 hover:text-white p-1 cursor-pointer shrink-0"
                  aria-label="Close preview"
                >
                  <span className="material-symbols-outlined text-base">close</span>
                </button>
              </div>

              <div className="text-[11px] text-white/80 flex items-start gap-1 mb-1.5">
                <span className="material-symbols-outlined text-orange-400 text-sm shrink-0 mt-0.5">
                  location_on
                </span>
                <span className="line-clamp-1">{selectedIssue.locationName}</span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-white/60 mb-2.5">
                <span className="font-mono bg-white/5 px-2 py-0.5 rounded border border-white/10">
                  {selectedIssue.lat?.toFixed(5)}°N, {selectedIssue.lng?.toFixed(5)}°E
                </span>
                <SLACountdownBadge
                  slaDeadline={selectedIssue.slaDeadline}
                  slaBreached={selectedIssue.slaBreached}
                  compact
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${selectedIssue.lat},${selectedIssue.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[115px] bg-white/10 hover:bg-white/15 text-white font-bold text-[10px] uppercase tracking-wider px-3 py-2 rounded-xl flex items-center justify-center gap-1 border border-white/15"
                >
                  <span className="material-symbols-outlined text-sm text-orange-400">directions</span>
                  <span>Navigate</span>
                </a>
                <button
                  type="button"
                  onClick={() => onSelectIssue(selectedIssue)}
                  className="flex-1 min-w-[115px] bg-orange-500 hover:bg-orange-400 text-black font-black text-[10px] uppercase tracking-wider px-3 py-2 rounded-xl flex items-center justify-center gap-1 cursor-pointer shadow-md"
                >
                  <span>Full Details</span>
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Complaint Location List Panel (Click any item to fly directly to its exact spot on Google Map) */}
        <div className="lg:col-span-4 glass-card rounded-3xl border border-white/15 p-4 flex flex-col max-h-[580px]">
          <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-white/10">
            <div>
              <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                <span className="material-symbols-outlined text-orange-400 text-lg">pin_drop</span>
                <span>Complaint Spots ({filteredIssues.length})</span>
              </h2>
              <p className="text-[10px] text-white/50">
                Tap any complaint to zoom into its exact Google Map spot
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {filteredIssues.length === 0 ? (
              <div className="text-center py-10 text-white/40 text-xs">
                No complaints in this category.
              </div>
            ) : (
              filteredIssues.map((issue) => {
                const isSelected = selectedIssue?.id === issue.id;
                return (
                  <button
                    key={issue.id}
                    type="button"
                    onClick={() => handleFocusIssue(issue)}
                    className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer space-y-1.5 ${
                      isSelected
                        ? "bg-orange-500/15 border-orange-500/60 shadow-[0_0_15px_rgba(249,115,22,0.2)]"
                        : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-black text-orange-400">
                        #{issue.ticketId || issue.id}
                      </span>
                      <span
                        className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                          issue.priority === "CRITICAL" || issue.priority === "EMERGENCY"
                            ? "bg-red-500/20 text-red-400 border-red-500/40"
                            : issue.priority === "HIGH"
                            ? "bg-orange-500/20 text-orange-400 border-orange-500/40"
                            : "bg-blue-500/20 text-blue-400 border-blue-500/40"
                        }`}
                      >
                        {issue.priority}
                      </span>
                    </div>

                    <p className="text-xs font-extrabold text-white line-clamp-1">{issue.title}</p>

                    <p className="text-[11px] text-white/70 flex items-center gap-1 line-clamp-1">
                      <span className="material-symbols-outlined text-xs text-orange-400 shrink-0">
                        location_on
                      </span>
                      <span className="truncate">{issue.locationName}</span>
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-white/50 pt-1">
                      <span className="font-mono">
                        {issue.lat?.toFixed(4)}°N, {issue.lng?.toFixed(4)}°E
                      </span>
                      <span className="text-orange-400 font-bold flex items-center gap-0.5">
                        Zoom <span className="material-symbols-outlined text-xs">my_location</span>
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Live Location Summary Stats */}
      <section className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="glass-card p-3.5 rounded-2xl border border-white/10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 shrink-0">
            <span className="material-symbols-outlined">pin_drop</span>
          </div>
          <div className="min-w-0">
            <span className="text-[9px] font-bold text-white/50 uppercase tracking-widest block truncate">
              Mapped Locations
            </span>
            <span className="text-base sm:text-lg font-black text-white">
              {densityHotspots.total} Pins
            </span>
          </div>
        </div>

        <div className="glass-card p-3.5 rounded-2xl border border-white/10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-500/20 border border-red-500/40 flex items-center justify-center text-red-400 shrink-0">
            <span className="material-symbols-outlined">emergency</span>
          </div>
          <div className="min-w-0">
            <span className="text-[9px] font-bold text-white/50 uppercase tracking-widest block truncate">
              Critical Spots
            </span>
            <span className="text-base sm:text-lg font-black text-red-400">
              {densityHotspots.emergencyCount} Severe
            </span>
          </div>
        </div>

        <div className="glass-card p-3.5 rounded-2xl border border-white/10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
            <span className="material-symbols-outlined">warning</span>
          </div>
          <div className="min-w-0">
            <span className="text-[9px] font-bold text-white/50 uppercase tracking-widest block truncate">
              High Priority
            </span>
            <span className="text-base sm:text-lg font-black text-amber-300">
              {densityHotspots.highCount} Active
            </span>
          </div>
        </div>

        <div className="glass-card p-3.5 rounded-2xl border border-white/10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
            <span className="material-symbols-outlined">speed</span>
          </div>
          <div className="min-w-0">
            <span className="text-[9px] font-bold text-white/50 uppercase tracking-widest block truncate">
              Avg Priority Score
            </span>
            <span className="text-base sm:text-lg font-black text-white">
              {densityHotspots.avgPriority} / 100
            </span>
          </div>
        </div>
      </section>

      {/* Mark Exact Complaint Location on Google Map Modal */}
      {showMarkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="glass-card rounded-3xl border border-orange-500/30 p-5 sm:p-6 max-w-2xl w-full max-h-[92vh] overflow-y-auto relative shadow-2xl">
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-white/10 gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-orange-400 text-2xl shrink-0">
                  add_location_alt
                </span>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-black text-white uppercase tracking-wider truncate">
                    Pin Exact Complaint Location
                  </h3>
                  <p className="text-xs text-white/60">
                    Search, use GPS, or tap Google Map to pinpoint the exact spot
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowMarkModal(false)}
                className="bg-white/10 hover:bg-white/20 text-white p-2 rounded-full cursor-pointer transition-all shrink-0"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <TamilNaduMapPicker
              selectedLat={pendingPin.lat}
              selectedLng={pendingPin.lng}
              onLocationSelect={(lat, lng, locationName) => {
                setPendingPin({ lat, lng, locationName });
              }}
            />

            <div className="mt-5 flex flex-wrap justify-end gap-2.5 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowMarkModal(false)}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onPinLocationForReport?.(pendingPin);
                  setShowMarkModal(false);
                  onNavigate("report");
                }}
                className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-black text-xs font-extrabold uppercase tracking-wider shadow-[0_0_16px_rgba(249,115,22,0.5)] cursor-pointer flex items-center gap-2"
              >
                <span>Report at This Spot</span>
                <span className="material-symbols-outlined text-sm">arrow_forward</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
