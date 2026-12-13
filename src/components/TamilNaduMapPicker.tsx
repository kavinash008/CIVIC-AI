import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  useMap,
  useMapsLibrary,
  MapMouseEvent,
} from "@vis.gl/react-google-maps";
import { useAutocompleteSuggestions } from "../hooks/useAutocompleteSuggestions";
import { reverseGeocodeCoords } from "../utils/reverseGeocode";

export interface TNLocation {
  name: string;
  district: string;
  lat: number;
  lng: number;
}

export const TN_DISTRICTS: TNLocation[] = [
  { name: "Chennai City", district: "Chennai District", lat: 13.0827, lng: 80.2707 },
  { name: "Coimbatore Central", district: "Coimbatore District", lat: 11.0168, lng: 76.9558 },
  { name: "Madurai Junction", district: "Madurai District", lat: 9.9252, lng: 78.1198 },
  { name: "Tiruchirappalli (Trichy)", district: "Tiruchirappalli District", lat: 10.7905, lng: 78.7047 },
  { name: "Salem Main Road", district: "Salem District", lat: 11.6643, lng: 78.146 },
  { name: "Tirunelveli Town", district: "Tirunelveli District", lat: 8.7139, lng: 77.7567 },
  { name: "Vellore Fort Area", district: "Vellore District", lat: 12.9165, lng: 79.1325 },
  { name: "Erode Central", district: "Erode District", lat: 11.341, lng: 77.7172 },
  { name: "Thanjavur Temple Circle", district: "Thanjavur District", lat: 10.787, lng: 79.1378 },
  { name: "Kanchipuram Silk Hub", district: "Kanchipuram District", lat: 12.8342, lng: 79.7036 },
  { name: "Kanyakumari Coast", district: "Kanyakumari District", lat: 8.0883, lng: 77.5385 },
  { name: "Tiruppur Textile Zone", district: "Tiruppur District", lat: 11.1085, lng: 77.3411 },
  { name: "Dindigul Bypass", district: "Dindigul District", lat: 10.3673, lng: 77.9803 },
  { name: "Cuddalore Port", district: "Cuddalore District", lat: 11.748, lng: 79.7714 },
  { name: "Thoothukudi (Tuticorin)", district: "Thoothukudi District", lat: 8.7642, lng: 78.1348 },
  { name: "Ramanathapuram", district: "Ramanathapuram District", lat: 9.3639, lng: 78.8395 },
];

export function findNearestDistrict(lat: number, lng: number): TNLocation {
  let nearest = TN_DISTRICTS[0];
  let minDistance = Infinity;

  TN_DISTRICTS.forEach((item) => {
    const d = Math.hypot(item.lat - lat, item.lng - lng);
    if (d < minDistance) {
      minDistance = d;
      nearest = item;
    }
  });

  return nearest;
}

interface MapCameraSyncProps {
  lat: number;
  lng: number;
  zoomTrigger: number;
  targetZoom: number;
}

/** Smoothly pans the Google Map whenever coordinates change programmatically (GPS, search, pill). */
const MapCameraSync: React.FC<MapCameraSyncProps> = ({
  lat,
  lng,
  zoomTrigger,
  targetZoom,
}) => {
  const map = useMap();

  useEffect(() => {
    if (!map || zoomTrigger === 0) return;
    map.panTo({ lat, lng });
    if (targetZoom) {
      map.setZoom(targetZoom);
    }
  }, [map, lat, lng, zoomTrigger, targetZoom]);

  return null;
};

interface TamilNaduMapPickerProps {
  selectedLat: number;
  selectedLng: number;
  onLocationSelect: (lat: number, lng: number, locationName: string) => void;
  compact?: boolean;
}

export const TamilNaduMapPicker: React.FC<TamilNaduMapPickerProps> = ({
  selectedLat,
  selectedLng,
  onLocationSelect,
  compact = false,
}) => {
  const [pinLat, setPinLat] = useState<number>(selectedLat || 13.0827);
  const [pinLng, setPinLng] = useState<number>(selectedLng || 80.2707);
  const [zoomTrigger, setZoomTrigger] = useState<number>(0);
  const [targetZoom, setTargetZoom] = useState<number>(15);
  const [mapTypeId, setMapTypeId] = useState<"roadmap" | "satellite" | "hybrid">("hybrid");
  const [resolvedAddress, setResolvedAddress] = useState<string>("");
  const [plusCode, setPlusCode] = useState<string | null>(null);
  const [isGeocoding, setIsGeocoding] = useState<boolean>(false);
  const [isDetectingGps, setIsDetectingGps] = useState<boolean>(false);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Places API (New) Autocomplete state
  const placesLib = useMapsLibrary("places");
  const [searchInput, setSearchInput] = useState<string>("");
  const [showDropdown, setShowDropdown] = useState<boolean>(false);
  const { suggestions, isLoading: isSearching, error: searchError, retry, resetSession } =
    useAutocompleteSuggestions(searchInput, ["in"]);

  const onLocationSelectRef = useRef(onLocationSelect);
  onLocationSelectRef.current = onLocationSelect;

  const districtInfo = findNearestDistrict(pinLat, pinLng);

  // Sync external selectedLat / selectedLng changes
  useEffect(() => {
    if (
      selectedLat &&
      selectedLng &&
      (Math.abs(selectedLat - pinLat) > 0.00001 || Math.abs(selectedLng - pinLng) > 0.00001)
    ) {
      setPinLat(selectedLat);
      setPinLng(selectedLng);
      setTargetZoom(16);
      setZoomTrigger((c) => c + 1);
    }
  }, [selectedLat, selectedLng]);

  // Reverse geocode coordinates via server proxy and notify parent
  const lookupExactAddress = useCallback(async (lat: number, lng: number, fallbackLabel?: string) => {
    setIsGeocoding(true);
    const result = await reverseGeocodeCoords(lat, lng);
    setIsGeocoding(false);

    if (result && result.formattedAddress && !result.isFallback) {
      setResolvedAddress(result.formattedAddress);
      setPlusCode(result.plusCode || null);
      onLocationSelectRef.current(lat, lng, result.formattedAddress);
    } else {
      const nearest = findNearestDistrict(lat, lng);
      const label =
        fallbackLabel ||
        `${nearest.name}, ${nearest.district}, Tamil Nadu (${lat.toFixed(5)}°N, ${lng.toFixed(5)}°E)`;
      setResolvedAddress(label);
      setPlusCode(null);
      onLocationSelectRef.current(lat, lng, label);
    }
  }, []);

  // Handle direct tap/click on Google Map
  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      const latLng = ev.detail?.latLng;
      if (!latLng) return;
      const newLat = latLng.lat;
      const newLng = latLng.lng;
      setPinLat(newLat);
      setPinLng(newLng);
      setGpsAccuracy(null);
      setGpsError(null);
      void lookupExactAddress(newLat, newLng);
    },
    [lookupExactAddress]
  );

  // Handle dragging the AdvancedMarker pin
  const handleMarkerDragEnd = useCallback(
    (e: google.maps.MapMouseEvent) => {
      if (!e.latLng) return;
      const newLat = e.latLng.lat();
      const newLng = e.latLng.lng();
      setPinLat(newLat);
      setPinLng(newLng);
      setGpsAccuracy(null);
      setGpsError(null);
      void lookupExactAddress(newLat, newLng);
    },
    [lookupExactAddress]
  );

  // Handle selecting a Places API (New) autocomplete suggestion
  const handleSelectPrediction = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      const place = suggestion.placePrediction.toPlace();
      try {
        await place.fetchFields({
          fields: ["displayName", "formattedAddress", "location", "viewport"],
        });

        const loc = place.location;
        if (loc) {
          const newLat = loc.lat();
          const newLng = loc.lng();
          const label = place.formattedAddress || place.displayName || suggestion.placePrediction.text.text;

          setPinLat(newLat);
          setPinLng(newLng);
          setResolvedAddress(label);
          setSearchInput(label);
          setShowDropdown(false);
          setGpsAccuracy(null);
          setGpsError(null);
          setTargetZoom(17);
          setZoomTrigger((c) => c + 1);
          onLocationSelectRef.current(newLat, newLng, label);
        }
        resetSession();
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("RESOURCE_EXHAUSTED") || msg.includes("429") || msg.includes("OVER_QUERY_LIMIT")) {
          window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
        }
        console.error("Failed to fetch place details:", err);
      }
    },
    [placesLib, resetSession]
  );

  // High-accuracy GPS detection
  const handleDetectExactGps = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setGpsError("GPS is not supported in this browser. Tap anywhere on Google Map to place the pin.");
      return;
    }

    setIsDetectingGps(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        setPinLat(latitude);
        setPinLng(longitude);
        setGpsAccuracy(Math.round(accuracy));
        setTargetZoom(17);
        setZoomTrigger((c) => c + 1);
        setIsDetectingGps(false);
        void lookupExactAddress(latitude, longitude);
      },
      (err) => {
        setIsDetectingGps(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError(
            "Location permission denied. Allow GPS in browser settings or search/tap your exact spot on the map."
          );
        } else {
          setGpsError("Unable to lock GPS signal. Please search your street or tap directly on Google Map.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      }
    );
  }, [lookupExactAddress]);

  const handleSelectDistrictPill = (dist: TNLocation) => {
    setPinLat(dist.lat);
    setPinLng(dist.lng);
    setGpsAccuracy(null);
    setGpsError(null);
    setTargetZoom(13);
    setZoomTrigger((c) => c + 1);
    void lookupExactAddress(dist.lat, dist.lng, `${dist.name}, ${dist.district}, Tamil Nadu`);
  };

  return (
    <div className="space-y-3 text-white">
      {/* Live Places Autocomplete Search + High Accuracy GPS Button */}
      <div className="space-y-2">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1 min-w-0">
            <span className="material-symbols-outlined text-orange-400 text-lg absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
              search
            </span>
            <input
              type="text"
              value={searchInput}
              onFocus={() => setShowDropdown(true)}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setShowDropdown(true);
              }}
              placeholder="Search exact street, landmark, ward (எ.கா: Anna Nagar, Madurai)..."
              className="w-full bg-black/50 border border-white/15 focus:border-orange-500 rounded-xl pl-10 pr-9 py-2.5 text-xs text-white placeholder-white/40 focus:outline-none transition-colors"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  resetSession();
                  setShowDropdown(false);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white p-1 cursor-pointer"
                aria-label="Clear search"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            )}

            {/* Places Autocomplete Suggestions Dropdown */}
            {showDropdown && (suggestions.length > 0 || isSearching || searchError) && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-[#0d1322] border border-orange-500/30 rounded-xl shadow-2xl overflow-hidden max-h-56 overflow-y-auto">
                {isSearching && (
                  <div className="px-3.5 py-2.5 text-xs text-white/60 flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm animate-spin text-orange-400">
                      sync
                    </span>
                    <span>Searching Google Places...</span>
                  </div>
                )}

                {searchError && !isSearching && (
                  <div className="px-3.5 py-2.5 text-xs text-amber-300 flex items-center justify-between gap-2">
                    <span>Unable to fetch place suggestions.</span>
                    <button
                      type="button"
                      onClick={retry}
                      className="text-orange-400 font-bold underline cursor-pointer shrink-0"
                    >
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
                        onClick={() => void handleSelectPrediction(suggestion)}
                        className="w-full text-left px-3.5 py-2.5 text-xs text-white/90 hover:bg-orange-500/15 border-b border-white/5 last:border-b-0 flex items-start gap-2.5 transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-orange-400 text-base shrink-0 mt-0.5">
                          location_on
                        </span>
                        <span className="leading-snug">{pred.text.text}</span>
                      </button>
                    );
                  })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleDetectExactGps}
            disabled={isDetectingGps}
            className="bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-black font-black text-[11px] uppercase tracking-wider px-4 py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-[0_0_16px_rgba(16,185,129,0.35)] transition-all cursor-pointer shrink-0 disabled:opacity-60"
          >
            <span className={`material-symbols-outlined text-base ${isDetectingGps ? "animate-spin" : ""}`}>
              {isDetectingGps ? "sync" : "my_location"}
            </span>
            <span>{isDetectingGps ? "Detecting GPS..." : "Exact GPS"}</span>
          </button>
        </div>

        {gpsError && (
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300 flex items-start gap-2">
            <span className="material-symbols-outlined text-sm shrink-0 mt-0.5">warning</span>
            <span>{gpsError}</span>
          </div>
        )}
      </div>

      {/* Quick Tamil Nadu District Jump Pills */}
      <div className="space-y-1">
        <label className="text-[9px] font-black uppercase text-white/50 tracking-widest block">
          Quick Jump — Tamil Nadu Cities (தமிழ்நாடு நகரங்கள்)
        </label>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 no-scrollbar">
          {TN_DISTRICTS.map((dist) => {
            const isSelected = districtInfo.district === dist.district;
            return (
              <button
                type="button"
                key={dist.district}
                onClick={() => handleSelectDistrictPill(dist)}
                className={`px-3 py-1.5 rounded-xl text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer border shrink-0 ${
                  isSelected
                    ? "bg-orange-500 text-black border-orange-400 shadow-[0_0_12px_rgba(249,115,22,0.5)]"
                    : "bg-white/5 text-white/70 hover:bg-white/10 border-white/10"
                }`}
              >
                {dist.name.split(" ")[0]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Google Map Container with Explicit Height (CF2) */}
      <div className="relative w-full rounded-2xl overflow-hidden border-2 border-orange-500/40 shadow-2xl bg-[#0b1120]">
        {/* Map Type Switcher Overlay */}
        <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1 bg-black/80 backdrop-blur-md p-1 rounded-xl border border-white/15">
          {(["roadmap", "satellite", "hybrid"] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setMapTypeId(type)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                mapTypeId === type
                  ? "bg-orange-500 text-black"
                  : "text-white/70 hover:text-white"
              }`}
            >
              {type === "roadmap" ? "Road" : type === "satellite" ? "Satellite" : "Hybrid"}
            </button>
          ))}
        </div>

        {/* GPS Accuracy Badge */}
        {gpsAccuracy !== null && (
          <div className="absolute top-2.5 right-2.5 z-10 bg-emerald-950/90 border border-emerald-400/40 text-emerald-300 px-2.5 py-1 rounded-xl text-[10px] font-black flex items-center gap-1 backdrop-blur-md">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
            <span>GPS ±{gpsAccuracy}m</span>
          </div>
        )}

        <div className={compact ? "w-full h-60" : "w-full h-72 sm:h-80"}>
          <GoogleMap
            mapId={import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || undefined}
            internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
            defaultCenter={{ lat: pinLat, lng: pinLng }}
            defaultZoom={15}
            mapTypeId={mapTypeId}
            gestureHandling="greedy"
            streetViewControl={false}
            fullscreenControl={false}
            mapTypeControl={false}
            onClick={handleMapClick}
            className="w-full h-full"
          >
            <MapCameraSync
              lat={pinLat}
              lng={pinLng}
              zoomTrigger={zoomTrigger}
              targetZoom={targetZoom}
            />

            <AdvancedMarker
              position={{ lat: pinLat, lng: pinLng }}
              draggable={true}
              onDragEnd={handleMarkerDragEnd}
              title="Exact Complaint Location (Drag to adjust)"
            >
              <Pin
                background="#f97316"
                borderColor="#7c2d12"
                glyphColor="#ffffff"
                scale={1.25}
              />
            </AdvancedMarker>
          </GoogleMap>
        </div>

        {/* Bottom Interactive Hint */}
        <div className="bg-black/85 px-3 py-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[10px]">
          <span className="text-orange-300 font-bold flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">touch_app</span>
            Tap map or drag pin to mark exact complaint spot (சரியான இடத்தை தேர்ந்தெடுக்கவும்)
          </span>
          <span className="font-mono font-bold text-white/70">
            {pinLat.toFixed(5)}°N, {pinLng.toFixed(5)}°E
          </span>
        </div>
      </div>

      {/* Resolved Exact Street Address Card */}
      <div className="bg-black/50 p-3 rounded-2xl border border-white/10 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] font-black uppercase text-emerald-400 tracking-wider flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">verified</span>
            Google Maps Exact Location (துல்லிய முகவரி)
          </span>
          {plusCode && (
            <span className="text-[10px] font-mono bg-white/5 border border-white/10 px-2 py-0.5 rounded-md text-white/70">
              Plus Code: {plusCode}
            </span>
          )}
        </div>

        {isGeocoding ? (
          <p className="text-xs text-orange-300 flex items-center gap-1.5">
            <span className="material-symbols-outlined text-sm animate-spin">sync</span>
            Fetching exact street address from Google Maps...
          </p>
        ) : (
          <p className="text-xs font-semibold text-white/90 leading-relaxed">
            {resolvedAddress || `${districtInfo.name}, ${districtInfo.district}, Tamil Nadu`}
          </p>
        )}

        <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[10px] text-white/50">
          <span className="font-mono">
            Lat: {pinLat.toFixed(6)} • Lng: {pinLng.toFixed(6)}
          </span>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${pinLat},${pinLng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-orange-400 hover:text-orange-300 font-bold flex items-center gap-1"
          >
            <span>Verify in Google Maps</span>
            <span className="material-symbols-outlined text-xs">open_in_new</span>
          </a>
        </div>
      </div>
    </div>
  );
};
