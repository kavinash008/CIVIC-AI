import React, { useState, useRef, useEffect } from "react";
import { CivicIssue } from "../types";
import { SLACountdownBadge } from "./SLACountdownBadge";

interface SwipeableIssueCardProps {
  issue: CivicIssue;
  layoutMode: "grid" | "list";
  onSelect: () => void;
  onArchive: (issue: CivicIssue) => void;
  onDelete: (issue: CivicIssue) => void;
  onUnarchive?: (issue: CivicIssue) => void;
  isArchivedView?: boolean;
}

const SWIPE_THRESHOLD = 80;

export const SwipeableIssueCard: React.FC<SwipeableIssueCardProps> = ({
  issue,
  layoutMode,
  onSelect,
  onArchive,
  onDelete,
  onUnarchive,
  isArchivedView = false,
}) => {
  const [offsetX, setOffsetX] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isDismissing, setIsDismissing] = useState<"left" | "right" | null>(null);

  const startXRef = useRef<number>(0);
  const startYRef = useRef<number>(0);
  const currentXRef = useRef<number>(0);
  const isHorizontalSwipeRef = useRef<boolean | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const touchStartTimeRef = useRef<number>(0);

  // Clean up any stray animations
  useEffect(() => {
    setOffsetX(0);
    setIsDismissing(null);
  }, [issue.id]);

  // Touch Start
  const handleTouchStart = (e: React.TouchEvent) => {
    if (isDismissing) return;
    const touch = e.touches[0];
    startXRef.current = touch.clientX;
    startYRef.current = touch.clientY;
    currentXRef.current = touch.clientX;
    touchStartTimeRef.current = Date.now();
    isHorizontalSwipeRef.current = null;
    setIsDragging(true);
  };

  // Touch Move
  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || isDismissing) return;
    const touch = e.touches[0];
    currentXRef.current = touch.clientX;
    const deltaX = touch.clientX - startXRef.current;
    const deltaY = touch.clientY - startYRef.current;

    // Decide if user is scrolling vertically or swiping horizontally
    if (isHorizontalSwipeRef.current === null) {
      if (Math.abs(deltaX) > 8 || Math.abs(deltaY) > 8) {
        if (Math.abs(deltaX) > Math.abs(deltaY)) {
          isHorizontalSwipeRef.current = true;
        } else {
          isHorizontalSwipeRef.current = false;
        }
      }
    }

    if (isHorizontalSwipeRef.current) {
      // Prevent browser default gesture like back navigation
      // Apply rubber band resistance beyond 120px
      let effectiveDelta = deltaX;
      if (Math.abs(deltaX) > 120) {
        const excess = Math.abs(deltaX) - 120;
        effectiveDelta = Math.sign(deltaX) * (120 + excess * 0.4);
      }
      setOffsetX(effectiveDelta);
    }
  };

  // Touch End
  const handleTouchEnd = () => {
    if (!isDragging || isDismissing) return;
    setIsDragging(false);

    const deltaX = currentXRef.current - startXRef.current;
    const isHorizontal = isHorizontalSwipeRef.current;
    const duration = Date.now() - touchStartTimeRef.current;

    if (isHorizontal) {
      if (deltaX > SWIPE_THRESHOLD) {
        // Swiped Right -> Archive (or Unarchive if archived view)
        setIsDismissing("right");
        setOffsetX(450);
        setTimeout(() => {
          if (isArchivedView && onUnarchive) {
            onUnarchive(issue);
          } else {
            onArchive(issue);
          }
        }, 220);
        return;
      } else if (deltaX < -SWIPE_THRESHOLD) {
        // Swiped Left -> Delete
        setIsDismissing("left");
        setOffsetX(-450);
        setTimeout(() => {
          onDelete(issue);
        }, 220);
        return;
      }
    } else if (isHorizontal === null && duration < 280 && Math.abs(deltaX) < 8) {
      // Quick tap without swipe movement
      onSelect();
      return;
    }

    // Spring back if below threshold
    setOffsetX(0);
    isHorizontalSwipeRef.current = null;
  };

  // Mouse drag support for desktop / browser emulation
  const handleMouseDown = (e: React.MouseEvent) => {
    // Only handle primary left click
    if (e.button !== 0 || isDismissing) return;
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    currentXRef.current = e.clientX;
    touchStartTimeRef.current = Date.now();
    isHorizontalSwipeRef.current = null;
    setIsDragging(true);

    const onMouseMove = (moveEvent: MouseEvent) => {
      currentXRef.current = moveEvent.clientX;
      const deltaX = moveEvent.clientX - startXRef.current;
      const deltaY = moveEvent.clientY - startYRef.current;

      if (isHorizontalSwipeRef.current === null) {
        if (Math.abs(deltaX) > 6 || Math.abs(deltaY) > 6) {
          isHorizontalSwipeRef.current = Math.abs(deltaX) > Math.abs(deltaY);
        }
      }

      if (isHorizontalSwipeRef.current) {
        let effectiveDelta = deltaX;
        if (Math.abs(deltaX) > 120) {
          const excess = Math.abs(deltaX) - 120;
          effectiveDelta = Math.sign(deltaX) * (120 + excess * 0.35);
        }
        setOffsetX(effectiveDelta);
      }
    };

    const onMouseUp = () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      setIsDragging(false);

      const deltaX = currentXRef.current - startXRef.current;
      const duration = Date.now() - touchStartTimeRef.current;

      if (isHorizontalSwipeRef.current) {
        if (deltaX > SWIPE_THRESHOLD) {
          setIsDismissing("right");
          setOffsetX(450);
          setTimeout(() => {
            if (isArchivedView && onUnarchive) {
              onUnarchive(issue);
            } else {
              onArchive(issue);
            }
          }, 220);
          return;
        } else if (deltaX < -SWIPE_THRESHOLD) {
          setIsDismissing("left");
          setOffsetX(-450);
          setTimeout(() => {
            onDelete(issue);
          }, 220);
          return;
        }
      } else if (isHorizontalSwipeRef.current === null && duration < 250 && Math.abs(deltaX) < 6) {
        onSelect();
        return;
      }

      setOffsetX(0);
      isHorizontalSwipeRef.current = null;
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const isSwipingRight = offsetX > 10;
  const isSwipingLeft = offsetX < -10;
  const rightThresholdReached = offsetX >= SWIPE_THRESHOLD;
  const leftThresholdReached = offsetX <= -SWIPE_THRESHOLD;

  return (
    <div
      ref={cardRef}
      className="relative overflow-hidden rounded-2xl touch-pan-y select-none transition-all duration-200"
      style={{
        maxHeight: isDismissing ? 0 : "800px",
        opacity: isDismissing ? 0 : 1,
        marginBottom: isDismissing ? 0 : undefined,
        transform: isDismissing ? "scaleY(0.85)" : "scaleY(1)",
        transition: isDismissing
          ? "all 0.25s cubic-bezier(0.4, 0, 0.2, 1)"
          : undefined,
      }}
    >
      {/* BACKGROUND UNDERLAY: Reveal on Horizontal Swipe */}
      <div className="absolute inset-0 rounded-2xl overflow-hidden flex items-stretch pointer-events-none">
        {/* Right Swipe Action Underlay: Archive / Restore */}
        <div
          className={`flex-1 flex items-center justify-start pl-6 gap-3 transition-colors duration-200 ${
            rightThresholdReached
              ? "bg-gradient-to-r from-emerald-600 to-emerald-700 text-white"
              : "bg-emerald-950/80 text-emerald-400"
          }`}
          style={{
            opacity: isSwipingRight ? Math.min(1, Math.max(0.15, offsetX / SWIPE_THRESHOLD)) : 0,
          }}
        >
          <div
            className={`w-11 h-11 rounded-full flex items-center justify-center transition-transform duration-200 ${
              rightThresholdReached
                ? "bg-white text-emerald-700 scale-110 shadow-lg"
                : "bg-emerald-500/20 text-emerald-400 scale-95"
            }`}
          >
            <span className="material-symbols-outlined text-2xl">
              {isArchivedView ? "unarchive" : "inventory_2"}
            </span>
          </div>
          <div className="text-left font-sans">
            <p className="text-xs font-black tracking-wider uppercase">
              {isArchivedView ? "Restore" : "Archive"}
            </p>
            <p className="text-[10px] text-white/70 font-semibold">
              {isArchivedView ? "மீட்டெடு" : "காப்பகம்"}
            </p>
          </div>
        </div>

        {/* Left Swipe Action Underlay: Delete */}
        <div
          className={`flex-1 flex items-center justify-end pr-6 gap-3 transition-colors duration-200 ${
            leftThresholdReached
              ? "bg-gradient-to-l from-red-600 to-red-700 text-white"
              : "bg-red-950/80 text-red-400"
          }`}
          style={{
            opacity: isSwipingLeft ? Math.min(1, Math.max(0.15, Math.abs(offsetX) / SWIPE_THRESHOLD)) : 0,
          }}
        >
          <div className="text-right font-sans">
            <p className="text-xs font-black tracking-wider uppercase">Delete</p>
            <p className="text-[10px] text-white/70 font-semibold">நீக்கு</p>
          </div>
          <div
            className={`w-11 h-11 rounded-full flex items-center justify-center transition-transform duration-200 ${
              leftThresholdReached
                ? "bg-white text-red-700 scale-110 shadow-lg"
                : "bg-red-500/20 text-red-400 scale-95"
            }`}
          >
            <span className="material-symbols-outlined text-2xl">delete_forever</span>
          </div>
        </div>
      </div>

      {/* FOREGROUND CARD */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        style={{
          transform: `translateX(${offsetX}px)`,
          transition: isDragging ? "none" : "transform 0.26s cubic-bezier(0.175, 0.885, 0.32, 1.15)",
        }}
        className={`glass-card rounded-2xl border border-white/10 shadow-lg relative p-4 sm:p-5 hover:border-orange-500/40 cursor-grab active:cursor-grabbing group ${
          layoutMode === "grid"
            ? "flex flex-col justify-between gap-3 h-full"
            : "flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        }`}
      >
        {/* Priority Left Indicator Stripe */}
        <div
          className={`absolute left-0 top-0 bottom-0 w-1.5 ${
            issue.priority === "CRITICAL" || issue.priority === "EMERGENCY"
              ? "bg-red-500"
              : issue.priority === "HIGH"
              ? "bg-orange-500"
              : "bg-blue-500"
          }`}
        ></div>

        {/* Card Content depending on Grid or List layout */}
        {layoutMode === "grid" ? (
          <>
            <div className="space-y-2 pl-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-mono font-black text-orange-400 bg-orange-500/10 border border-orange-500/30 px-2 py-0.5 rounded">
                    #{issue.ticketId || issue.id}
                  </span>
                  {issue.isArchived && (
                    <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] font-black uppercase px-2 py-0.5 rounded flex items-center gap-1">
                      <span className="material-symbols-outlined text-[11px]">inventory_2</span>
                      <span>Archived</span>
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <SLACountdownBadge slaDeadline={issue.slaDeadline} slaBreached={issue.slaBreached} compact />
                  {/* Quick Action Button for Desktop / Non-touch users */}
                  <div className="flex items-center gap-1 ml-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      title={isArchivedView ? "Restore to active" : "Archive complaint"}
                      onClick={() => (isArchivedView && onUnarchive ? onUnarchive(issue) : onArchive(issue))}
                      className="p-1.5 rounded-lg text-white/40 hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-base">
                        {isArchivedView ? "unarchive" : "inventory_2"}
                      </span>
                    </button>
                    <button
                      type="button"
                      title="Delete complaint"
                      onClick={() => onDelete(issue)}
                      className="p-1.5 rounded-lg text-white/40 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-base">delete</span>
                    </button>
                  </div>
                </div>
              </div>

              <h3 className="text-sm sm:text-base font-extrabold text-white group-hover:text-orange-400 transition-colors line-clamp-2">
                {issue.title}
              </h3>

              <p className="text-xs text-white/70 line-clamp-2">{issue.description}</p>
            </div>

            <div className="pl-2 pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${
                    issue.status === "Awaiting Citizen Verification"
                      ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40 animate-pulse"
                      : issue.status === "Escalated"
                      ? "bg-red-500/20 text-red-400 border-red-500/40"
                      : issue.status === "Resolved" || issue.status === "Closed"
                      ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                      : "bg-orange-500/20 text-orange-400 border-orange-500/40"
                  }`}
                >
                  {issue.status}
                </span>

                {issue.whatsAppImpactVerified && (
                  <span className="bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded text-[9px] font-bold flex items-center gap-1">
                    <span className="material-symbols-outlined text-[11px] text-emerald-400">chat</span>
                    <span>Verified</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black text-orange-400 shrink-0">
                  Score: {issue.priorityScore}/100
                </span>
                {/* Visual drag hint badge */}
                <span className="text-[10px] text-white/30 hidden group-hover:inline-block">
                  ↔ Swipe
                </span>
              </div>
            </div>
          </>
        ) : (
          /* LIST LAYOUT */
          <>
            <div className="pl-2 space-y-1 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-mono font-black text-orange-400 bg-orange-500/10 border border-orange-500/30 px-2 py-0.5 rounded">
                  #{issue.ticketId || issue.id}
                </span>
                {issue.isArchived && (
                  <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] font-black uppercase px-2 py-0.5 rounded flex items-center gap-1">
                    <span className="material-symbols-outlined text-[11px]">inventory_2</span>
                    <span>Archived</span>
                  </span>
                )}
                <span className="text-[10px] font-bold text-white/50 truncate max-w-xs">
                  📍 {issue.locationName}
                </span>
                {issue.breakdown?.affectedPeopleEstimate && (
                  <span className="text-[9px] font-extrabold text-orange-300 bg-orange-500/10 px-2 py-0.5 rounded border border-orange-500/20 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[10px]">groups</span>
                    <span>~{issue.breakdown.affectedPeopleEstimate.toLocaleString()} affected</span>
                  </span>
                )}
              </div>

              <h3 className="text-sm sm:text-base font-extrabold text-white group-hover:text-orange-400 transition-colors">
                {issue.title}
              </h3>

              <div className="flex flex-wrap items-center gap-2 text-[10px] text-white/60 font-semibold">
                <span className="text-orange-400 font-bold">{issue.category}</span>
                <span>• {issue.department}</span>
                <span>• Score: {issue.priorityScore}/100</span>
              </div>
            </div>

            <div className="pl-2 sm:pl-0 flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/5">
              <SLACountdownBadge slaDeadline={issue.slaDeadline} slaBreached={issue.slaBreached} compact />

              <span
                className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider border ${
                  issue.status === "Awaiting Citizen Verification"
                    ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40 animate-pulse"
                    : issue.status === "Escalated"
                    ? "bg-red-500/20 text-red-400 border-red-500/40"
                    : issue.status === "Resolved" || issue.status === "Closed"
                    ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                    : "bg-orange-500/20 text-orange-400 border-orange-500/40"
                }`}
              >
                {issue.status}
              </span>

              {/* Action Buttons for non-touch / fallback */}
              <div className="flex items-center gap-1 ml-1" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  title={isArchivedView ? "Restore to active" : "Archive complaint"}
                  onClick={() => (isArchivedView && onUnarchive ? onUnarchive(issue) : onArchive(issue))}
                  className="p-1.5 rounded-lg text-white/40 hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base">
                    {isArchivedView ? "unarchive" : "inventory_2"}
                  </span>
                </button>
                <button
                  type="button"
                  title="Delete complaint"
                  onClick={() => onDelete(issue)}
                  className="p-1.5 rounded-lg text-white/40 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base">delete</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
