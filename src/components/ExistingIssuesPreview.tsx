import React, { useState, useMemo } from "react";
import { CivicIssue } from "../types";

interface ExistingIssuesPreviewProps {
  issues: CivicIssue[];
  selectedLat: number;
  selectedLng: number;
  selectedCategory: string;
  currentTitle?: string;
  onSelectIssue: (issue: CivicIssue) => void;
  onIssueSupported?: (updatedIssue: CivicIssue) => void;
}

// Haversine formula to compute great-circle distance between two points in km
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  if (typeof lat1 !== "number" || typeof lon1 !== "number" || typeof lat2 !== "number" || typeof lon2 !== "number") {
    return 9999;
  }
  const R = 6371; // Radius of Earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Format distance human-readably
export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    const meters = Math.round(distanceKm * 1000);
    return `${meters} m away`;
  }
  return `${distanceKm.toFixed(1)} km away`;
}

// Estimate walking time
export function getEstimatedWalkTime(distanceKm: number): string {
  const minutes = Math.round((distanceKm / 4.5) * 60); // 4.5 km/h walking speed
  if (minutes <= 1) return "< 1 min walk";
  if (minutes < 60) return `~${minutes} min walk`;
  const hours = (minutes / 60).toFixed(1);
  return `~${hours} hr travel`;
}

export const ExistingIssuesPreview: React.FC<ExistingIssuesPreviewProps> = ({
  issues,
  selectedLat,
  selectedLng,
  selectedCategory,
  currentTitle = "",
  onSelectIssue,
  onIssueSupported,
}) => {
  const [maxRadiusKm, setMaxRadiusKm] = useState<number>(5); // default 5 km
  const [filterDuplicatesOnly, setFilterDuplicatesOnly] = useState<boolean>(false);
  const [supportedIssueIds, setSupportedIssueIds] = useState<Record<string, boolean>>({});
  const [isSupportingId, setIsSupportingId] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);

  // Normalize category mapping
  const normalizedCategory = useMemo(() => {
    const cat = (selectedCategory || "").toLowerCase();
    if (cat === "road" || cat.includes("road") || cat.includes("pothole")) return "road";
    if (cat === "water" || cat.includes("water") || cat.includes("leak")) return "water";
    if (cat === "light" || cat.includes("light") || cat.includes("lamp")) return "light";
    if (cat === "garbage" || cat.includes("waste") || cat.includes("trash")) return "garbage";
    return cat;
  }, [selectedCategory]);

  // Process all issues with calculated distances
  const issuesWithDistance = useMemo(() => {
    return issues
      .map((issue) => {
        const dist = calculateDistanceKm(selectedLat, selectedLng, issue.lat, issue.lng);
        const issueCat = (issue.category || "").toLowerCase();

        // Check category similarity
        const isSameCategory =
          (normalizedCategory === "road" && (issueCat.includes("road") || issueCat.includes("pothole"))) ||
          (normalizedCategory === "water" && (issueCat.includes("water") || issueCat.includes("leak") || issueCat.includes("pipe"))) ||
          (normalizedCategory === "light" && (issueCat.includes("light") || issueCat.includes("lamp") || issueCat.includes("electric"))) ||
          (normalizedCategory === "garbage" && (issueCat.includes("garbage") || issueCat.includes("waste") || issueCat.includes("sanitation"))) ||
          issueCat === normalizedCategory;

        // Check potential duplicate criteria (very close distance + same category or title keyword overlap)
        const titleKeywords = currentTitle.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
        const hasKeywordOverlap = titleKeywords.some((w) =>
          issue.title.toLowerCase().includes(w) || issue.description.toLowerCase().includes(w)
        );

        const isPotentialDuplicate = dist <= 1.5 && (isSameCategory || hasKeywordOverlap);

        return {
          ...issue,
          distanceKm: dist,
          isSameCategory,
          isPotentialDuplicate,
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [issues, selectedLat, selectedLng, normalizedCategory, currentTitle]);

  // Filtered issues based on radius and user selection
  const visibleIssues = useMemo(() => {
    return issuesWithDistance.filter((issue) => {
      if (filterDuplicatesOnly) {
        return issue.isPotentialDuplicate && issue.distanceKm <= maxRadiusKm;
      }
      return issue.distanceKm <= maxRadiusKm;
    });
  }, [issuesWithDistance, maxRadiusKm, filterDuplicatesOnly]);

  // High duplicate threat list (within 1km + matching category)
  const potentialDuplicates = useMemo(() => {
    return issuesWithDistance.filter((i) => i.isPotentialDuplicate && i.distanceKm <= 2);
  }, [issuesWithDistance]);

  // Handle citizen supporting existing issue (+1 endorsement)
  const handleSupportIssue = async (e: React.MouseEvent, issue: CivicIssue) => {
    e.stopPropagation();
    const issueId = issue.id || issue.ticketId;
    if (supportedIssueIds[issueId] || isSupportingId) return;

    setIsSupportingId(issueId);
    try {
      const res = await fetch(`/api/issues/${issueId}/support`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supporterName: "Nearby Citizen (Duplicate Endorsement)",
          reason: "Reported via Duplicate Prevention nearby radar.",
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSupportedIssueIds((prev) => ({ ...prev, [issueId]: true }));
        if (onIssueSupported && data.issue) {
          onIssueSupported(data.issue);
        }
      }
    } catch (err) {
      console.error("Failed to endorse existing issue:", err);
    } finally {
      setIsSupportingId(null);
    }
  };

  return (
    <div className="glass-card rounded-2xl p-4 sm:p-5 border border-white/10 space-y-3.5 transition-all">
      {/* Header & Toggle Bar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-orange-500/20 text-orange-400 border border-orange-500/30 flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px]">radar</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs sm:text-sm font-extrabold text-white uppercase tracking-wider">
                Existing Issues Nearby / அருகிலுள்ள புகார்கள்
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-orange-500/20 text-orange-400 border border-orange-500/30">
                {issuesWithDistance.filter((i) => i.distanceKm <= maxRadiusKm).length} Nearby
              </span>
            </div>
            <p className="text-[11px] text-white/60">
              Location proximity radar detects reported complaints to prevent duplicate filing.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsCollapsed((prev) => !prev)}
          className="text-white/60 hover:text-white p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer text-xs flex items-center gap-1"
          title={isCollapsed ? "Expand preview" : "Collapse preview"}
        >
          <span className="material-symbols-outlined text-[18px]">
            {isCollapsed ? "expand_more" : "expand_less"}
          </span>
        </button>
      </div>

      {/* Duplicate Prevention Alert Banner */}
      {potentialDuplicates.length > 0 && (
        <div className="p-3.5 rounded-xl bg-gradient-to-r from-red-500/20 via-orange-500/15 to-transparent border border-red-500/40 text-left animate-fadeIn">
          <div className="flex items-start gap-2.5">
            <div className="w-7 h-7 rounded-full bg-red-500/30 border border-red-500/50 flex items-center justify-center text-red-400 shrink-0 mt-0.5">
              <span className="material-symbols-outlined text-[16px]">warning</span>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-red-400 uppercase tracking-wider">
                  ⚠️ Potential Duplicate Detected ({potentialDuplicates.length})
                </span>
                <span className="text-[10px] bg-red-500/20 text-red-300 px-2 py-0.5 rounded-md border border-red-500/30 font-bold">
                  {formatDistance(potentialDuplicates[0].distanceKm)}
                </span>
              </div>
              <p className="text-[11px] text-white/80 mt-1 leading-relaxed">
                An active ticket in the same category was already reported nearby (
                <strong className="text-orange-300">#{potentialDuplicates[0].ticketId}</strong>: "
                {potentialDuplicates[0].title}"). You can endorse the existing ticket below instead of creating a duplicate.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Expanded Controls & List */}
      {!isCollapsed && (
        <>
          {/* Radius & Duplicate Filter Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] uppercase font-bold text-white/50">Radius:</span>
              <div className="inline-flex rounded-lg bg-black/40 p-0.5 border border-white/10 text-[10px]">
                {[1, 3, 5, 10].map((radius) => (
                  <button
                    key={radius}
                    type="button"
                    onClick={() => setMaxRadiusKm(radius)}
                    className={`px-2 py-1 rounded-md font-bold transition-all cursor-pointer ${
                      maxRadiusKm === radius
                        ? "bg-orange-500 text-black shadow-sm"
                        : "text-white/60 hover:text-white"
                    }`}
                  >
                    {radius} km
                  </button>
                ))}
              </div>
            </div>

            {/* Filter duplicate candidates button */}
            {potentialDuplicates.length > 0 && (
              <button
                type="button"
                onClick={() => setFilterDuplicatesOnly((prev) => !prev)}
                className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-lg border transition-all flex items-center gap-1 cursor-pointer ${
                  filterDuplicatesOnly
                    ? "bg-red-500/20 text-red-300 border-red-500/50"
                    : "bg-white/5 text-white/70 border-white/10 hover:text-white"
                }`}
              >
                <span className="material-symbols-outlined text-[13px]">filter_alt</span>
                {filterDuplicatesOnly ? "Showing Duplicates Only" : `Show Duplicates (${potentialDuplicates.length})`}
              </button>
            )}
          </div>

          {/* Issue Cards List */}
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {visibleIssues.length === 0 ? (
              <div className="text-center py-6 px-4 rounded-xl bg-white/5 border border-white/10">
                <span className="material-symbols-outlined text-green-400 text-3xl mb-1">check_circle</span>
                <p className="text-xs font-bold text-white">No issues reported within {maxRadiusKm} km</p>
                <p className="text-[10px] text-white/50 mt-0.5">
                  Your complaint will be the primary registered ticket for this zone.
                </p>
              </div>
            ) : (
              visibleIssues.map((issue) => {
                const issueId = issue.id || issue.ticketId;
                const isSupported = !!supportedIssueIds[issueId];
                const isClosest = issue.distanceKm <= 0.5;

                return (
                  <div
                    key={issueId}
                    onClick={() => onSelectIssue(issue)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer group text-left ${
                      issue.isPotentialDuplicate
                        ? "bg-orange-500/10 hover:bg-orange-500/15 border-orange-500/40 hover:border-orange-500/60"
                        : "bg-white/5 hover:bg-white/10 border-white/10 hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-mono font-bold text-orange-400">
                          #{issue.ticketId || issue.id}
                        </span>

                        {/* Distance Badge */}
                        <span
                          className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-0.5 border ${
                            isClosest
                              ? "bg-red-500/20 text-red-300 border-red-500/40"
                              : "bg-blue-500/20 text-blue-300 border-blue-500/40"
                          }`}
                        >
                          <span className="material-symbols-outlined text-[10px]">near_me</span>
                          {formatDistance(issue.distanceKm)} ({getEstimatedWalkTime(issue.distanceKm)})
                        </span>

                        {/* Duplicate warning tag if applicable */}
                        {issue.isPotentialDuplicate && (
                          <span className="text-[9px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 py-0.5 rounded">
                            Same Category Match
                          </span>
                        )}
                      </div>

                      {/* Status badge */}
                      <span
                        className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border shrink-0 ${
                          issue.status === "Resolved" || issue.status === "Closed"
                            ? "bg-green-500/20 text-green-400 border-green-500/30"
                            : issue.status === "Escalated"
                            ? "bg-red-500/20 text-red-400 border-red-500/30 animate-pulse"
                            : issue.status === "Action Taken" || issue.status === "Awaiting Citizen Verification"
                            ? "bg-purple-500/20 text-purple-400 border-purple-500/30"
                            : "bg-orange-500/20 text-orange-400 border-orange-500/30"
                        }`}
                      >
                        {issue.status}
                      </span>
                    </div>

                    <div className="flex gap-3">
                      {issue.imageUrl && (
                        <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 border border-white/10 bg-black/40">
                          <img
                            src={issue.imageUrl}
                            alt={issue.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-bold text-white truncate group-hover:text-orange-300 transition-colors">
                          {issue.title}
                        </h4>
                        <p className="text-[11px] text-white/60 line-clamp-1 mt-0.5">
                          {issue.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-[10px] text-white/50">
                          <span className="flex items-center gap-1">
                            <span className="material-symbols-outlined text-[12px] text-orange-400">
                              location_on
                            </span>
                            <span className="truncate max-w-[140px]">{issue.locationName}</span>
                          </span>

                          <span className="flex items-center gap-1">
                            <span className="material-symbols-outlined text-[12px] text-blue-400">
                              account_balance
                            </span>
                            <span className="truncate max-w-[120px]">{issue.department}</span>
                          </span>

                          {issue.supportCount && issue.supportCount > 1 && (
                            <span className="text-orange-400 font-bold flex items-center gap-0.5">
                              <span className="material-symbols-outlined text-[12px]">group</span>
                              {issue.supportCount} citizens affected
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Action Bar inside card */}
                    <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-white/10">
                      <div className="text-[10px] text-white/40">
                        Reported: <strong className="text-white/70">{issue.date || "Recent"}</strong>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Upvote / Support button to prevent duplicate */}
                        <button
                          type="button"
                          onClick={(e) => handleSupportIssue(e, issue)}
                          disabled={isSupported || isSupportingId === issueId}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer ${
                            isSupported
                              ? "bg-green-500/20 text-green-300 border border-green-500/40"
                              : "bg-orange-500/20 hover:bg-orange-500/30 text-orange-300 border border-orange-500/40 hover:scale-105"
                          }`}
                          title="Click to endorse this ticket if you are facing the exact same issue"
                        >
                          <span className="material-symbols-outlined text-[13px]">
                            {isSupported ? "check_circle" : "thumb_up"}
                          </span>
                          {isSupported
                            ? "Endorsed (+1)"
                            : isSupportingId === issueId
                            ? "Saving..."
                            : "I'm Affected (+1)"}
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectIssue(issue)}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold text-white/70 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>Track</span>
                          <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
};
