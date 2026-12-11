import React, { useState, useMemo, useEffect } from "react";
import { CivicIssue, NavigationTab, UserProfile } from "../types";
import { ResolutionTrendChart } from "./ResolutionTrendChart";
import { DepartmentPerformanceChart } from "./DepartmentPerformanceChart";
import { CitizenImpactSection } from "./CitizenImpactSection";
import { CommunityImpactSection } from "./CommunityImpactSection";
import { SLACountdownBadge } from "./SLACountdownBadge";
import { SwipeableIssueCard } from "./SwipeableIssueCard";
import { evaluateCitizenBadges } from "../utils/citizenBadgeService";

interface DashboardScreenProps {
  issues: CivicIssue[];
  onSelectIssue: (issue: CivicIssue) => void;
  onNavigate: (tab: NavigationTab) => void;
  user?: UserProfile;
  onOpenWhatsAppAi?: (issue: CivicIssue) => void;
  onArchiveIssue?: (issue: CivicIssue) => void;
  onDeleteIssue?: (issue: CivicIssue) => void;
  onRestoreIssue?: (issue: CivicIssue) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  issues,
  onSelectIssue,
  onNavigate,
  user = {
    name: "Michael Chen",
    email: "michael.c@example.com",
    mobile: "+1 (555) 234-5678",
    avatarUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBVpPwVPV6fl-R7ZdKSNTlJrhmXqkdhl7-na-GrzyzOY5_1FN_tX206sEf3_6FWgzOu-gg9mqSALJ0zQrqeGnQFpawDbXcuM3c4m3Bo3YM8QILc4eYUFpcIHlbLna1jVTj8zFdVYy7FbuMrdVL27x1MYDbX-loE1y_VYsCiQz2tq5HchLY2ZNt05TdfiVRXy9kiNoEXb6y2Og5vakUcCXIgvOgzj1Q93cvZP4S_WVT6aC_i6ZbheRy6",
    role: "citizen",
    isLoggedIn: true,
  },
  onOpenWhatsAppAi,
  onArchiveIssue,
  onDeleteIssue,
  onRestoreIssue,
}) => {
  // Navigation / View Tabs
  const [activeTab, setActiveTab] = useState<"all" | "community_impact" | "tickets">("all");

  // Archive Filter View: active (default), archived, or all
  const [archiveView, setArchiveView] = useState<"active" | "archived" | "all">("active");

  // Swipe Gesture Tutorial Banner on mobile
  const [showSwipeHint, setShowSwipeHint] = useState<boolean>(true);

  // Undo Notification Toast State
  const [undoToast, setUndoToast] = useState<{
    type: "archive" | "delete";
    issue: CivicIssue;
    message: string;
    messageTamil: string;
    expiresAt: number;
  } | null>(null);
  const [undoTimeLeft, setUndoTimeLeft] = useState<number>(6);

  // Undo countdown timer
  useEffect(() => {
    if (!undoToast) return;
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((undoToast.expiresAt - Date.now()) / 1000));
      setUndoTimeLeft(remaining);
      if (remaining <= 0) {
        setUndoToast(null);
      }
    }, 250);

    return () => clearInterval(interval);
  }, [undoToast]);

  // Handlers for Archive / Delete / Restore
  const handleArchive = (issue: CivicIssue) => {
    onArchiveIssue?.(issue);
    setUndoToast({
      type: "archive",
      issue,
      message: `Grievance #${issue.ticketId || issue.id} archived`,
      messageTamil: "புகார் காப்பகப்படுத்தப்பட்டது",
      expiresAt: Date.now() + 6000,
    });
    setUndoTimeLeft(6);
  };

  const handleDelete = (issue: CivicIssue) => {
    onDeleteIssue?.(issue);
    setUndoToast({
      type: "delete",
      issue,
      message: `Grievance #${issue.ticketId || issue.id} deleted`,
      messageTamil: "புகார் நீக்கப்பட்டது",
      expiresAt: Date.now() + 6000,
    });
    setUndoTimeLeft(6);
  };

  const handleUnarchive = (issue: CivicIssue) => {
    onRestoreIssue?.(issue);
  };

  const handleUndo = () => {
    if (undoToast) {
      onRestoreIssue?.(undoToast.issue);
      setUndoToast(null);
    }
  };

  // Filter States
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedPriority, setSelectedPriority] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showMobileSidebar, setShowMobileSidebar] = useState<boolean>(false);
  const [showFullImpact, setShowFullImpact] = useState<boolean>(false);
  const [layoutMode, setLayoutMode] = useState<"grid" | "list">("grid");

  // Available filter options
  const CATEGORIES = [
    { label: "All Categories", value: "ALL", icon: "apps" },
    { label: "Street Light", value: "Street Light", icon: "lightbulb" },
    { label: "Water Leakage", value: "Water Leakage", icon: "water_drop" },
    { label: "Drainage Issue", value: "Drainage Issue", icon: "waves" },
    { label: "Road Damage", value: "Road Damage", icon: "construction" },
    { label: "Garbage / Waste", value: "Garbage", icon: "delete" },
  ];

  const PRIORITIES = [
    { label: "All Priorities", value: "ALL", color: "text-white" },
    { label: "Critical", value: "CRITICAL", color: "text-red-400" },
    { label: "High", value: "HIGH", color: "text-orange-400" },
    { label: "Medium", value: "MEDIUM", color: "text-blue-400" },
    { label: "Low", value: "LOW", color: "text-slate-400" },
  ];

  const STATUSES = [
    { label: "All Statuses", value: "ALL" },
    { label: "Assigned", value: "Assigned" },
    { label: "In Progress", value: "In Progress" },
    { label: "Awaiting Verification", value: "Awaiting Citizen Verification" },
    { label: "Escalated", value: "Escalated" },
    { label: "Resolved", value: "Resolved" },
  ];

  // Active Filter Count
  const activeFilterCount =
    (selectedCategory !== "ALL" ? 1 : 0) +
    (selectedPriority !== "ALL" ? 1 : 0) +
    (selectedStatus !== "ALL" ? 1 : 0) +
    (searchQuery.trim() !== "" ? 1 : 0);

  // Reset all filters
  const handleResetFilters = () => {
    setSelectedCategory("ALL");
    setSelectedPriority("ALL");
    setSelectedStatus("ALL");
    setSearchQuery("");
  };

  // Counts for tabs
  const activeCount = useMemo(
    () => issues.filter((i) => !i.isDeleted && !i.isArchived).length,
    [issues]
  );
  const archivedCount = useMemo(
    () => issues.filter((i) => !i.isDeleted && Boolean(i.isArchived)).length,
    [issues]
  );

  // Filter computation
  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      // Exclude deleted issues
      if (issue.isDeleted) return false;

      // Filter by archive view mode
      if (archiveView === "active" && issue.isArchived) return false;
      if (archiveView === "archived" && !issue.isArchived) return false;

      if (selectedCategory !== "ALL") {
        const catMatch = issue.category
          .toLowerCase()
          .includes(selectedCategory.toLowerCase());
        if (!catMatch) return false;
      }

      if (selectedPriority !== "ALL" && issue.priority !== selectedPriority) {
        return false;
      }

      if (selectedStatus !== "ALL" && issue.status !== selectedStatus) {
        return false;
      }

      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase();
        const matchTitle = issue.title.toLowerCase().includes(query);
        const matchDesc = issue.description.toLowerCase().includes(query);
        const matchLoc = issue.locationName.toLowerCase().includes(query);
        const matchId = issue.id.toLowerCase().includes(query);
        const matchTicket = issue.ticketId && issue.ticketId.toLowerCase().includes(query);
        if (!matchTitle && !matchDesc && !matchLoc && !matchId && !matchTicket) return false;
      }

      return true;
    });
  }, [issues, archiveView, selectedCategory, selectedPriority, selectedStatus, searchQuery]);


  const totalCitizensAffected = useMemo(() => {
    return issues.reduce((acc, issue) => {
      if (issue.breakdown?.affectedPeopleEstimate && issue.breakdown.affectedPeopleEstimate > 0) {
        return acc + issue.breakdown.affectedPeopleEstimate;
      }
      const sev = (issue.breakdown?.severity || issue.priorityScore || 50) / 100;
      const imp = (issue.breakdown?.publicImpact || 60) / 100;
      const base = issue.priority === "CRITICAL" ? 3000 : issue.priority === "HIGH" ? 1500 : 400;
      return acc + Math.round(base * sev * imp);
    }, 0);
  }, [issues]);

  const awaitingVerificationCount = issues.filter(
    (i) => i.status === "Awaiting Citizen Verification"
  ).length;

  const citizenReputation = useMemo(
    () => evaluateCitizenBadges(user, issues),
    [user, issues]
  );

  return (
    <main className="px-3 sm:px-6 py-6 max-w-[1440px] mx-auto space-y-6 pb-32 md:pb-14 w-full relative z-10 text-white">
      {/* Welcome & Citizen Impact Top Banner */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="bg-orange-500/20 text-orange-400 border border-orange-500/40 text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                SLA & Escalation Tracker Active
              </span>
              <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                ~{totalCitizensAffected.toLocaleString()} Citizens Impacted
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-wide uppercase flex items-center gap-2">
              <span className="material-symbols-outlined text-orange-400 text-2xl sm:text-3xl">dashboard</span>
              <span>Grievance & Accountability Dashboard</span>
            </h1>

            <p className="text-xs sm:text-sm text-white/60 mt-0.5">
              Real-time community impact telemetry, 24/7 AI grievance assessment, and SLA resolution tracking.
            </p>

            {/* Top Earned Badges Strip */}
            {citizenReputation.topEquippedBadges.length > 0 && (
              <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-wider text-white/50 flex items-center gap-1">
                  <span className="material-symbols-outlined text-xs text-orange-400">workspace_premium</span>
                  <span>Citizen Honors:</span>
                </span>
                {citizenReputation.topEquippedBadges.map((badge) => (
                  <button
                    key={badge.id}
                    type="button"
                    onClick={() => setShowFullImpact(true)}
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border cursor-pointer hover:scale-105 transition-all shadow-sm ${badge.badgePillBg}`}
                    title={`${badge.title} (${badge.titleTa}): ${badge.description}`}
                  >
                    <span className="material-symbols-outlined text-xs">{badge.icon}</span>
                    <span>{badge.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setActiveTab(activeTab === "community_impact" ? "all" : "community_impact")}
              className={`border px-3.5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-lg shrink-0 ${
                activeTab === "community_impact"
                  ? "bg-orange-500 text-black border-orange-400 shadow-[0_0_20px_rgba(249,115,22,0.4)]"
                  : "bg-white/5 border-white/10 text-white hover:bg-white/10"
              }`}
            >
              <span className="material-symbols-outlined text-base">groups</span>
              <span>Community Impact</span>
            </button>

            <button
              onClick={() => setShowFullImpact(!showFullImpact)}
              className="bg-gradient-to-r from-orange-500/20 to-amber-500/20 border border-orange-500/40 text-orange-400 hover:bg-orange-500/30 px-3.5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-lg shrink-0"
            >
              <span className="material-symbols-outlined text-base">military_tech</span>
              <span>{showFullImpact ? "Hide Badges" : `Badges (${citizenReputation.unlockedBadges.length}/${citizenReputation.badges.length})`}</span>
            </button>
          </div>
        </div>

        {/* Dashboard Primary Navigation Tabs - Clean Mobile Scrollable Strip */}
        <div className="flex items-center gap-1.5 p-1 bg-white/5 rounded-2xl border border-white/10 w-full overflow-x-auto no-scrollbar scroll-smooth">
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
              activeTab === "all"
                ? "bg-orange-500 text-black shadow-md"
                : "text-white/60 hover:text-white"
            }`}
          >
            <span className="material-symbols-outlined text-sm">dashboard</span>
            <span>Comprehensive View</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("community_impact")}
            className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
              activeTab === "community_impact"
                ? "bg-orange-500 text-black shadow-md"
                : "text-white/60 hover:text-white"
            }`}
          >
            <span className="material-symbols-outlined text-sm">groups</span>
            <span>Community Impact</span>
            <span className={`px-2 py-0.2 rounded-full text-[9px] font-black ${activeTab === "community_impact" ? "bg-black/30 text-white" : "bg-orange-500/20 text-orange-400"}`}>
              {totalCitizensAffected.toLocaleString()}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("tickets")}
            className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
              activeTab === "tickets"
                ? "bg-orange-500 text-black shadow-md"
                : "text-white/60 hover:text-white"
            }`}
          >
            <span className="material-symbols-outlined text-sm">assignment</span>
            <span>Tickets & Pipeline ({issues.length})</span>
          </button>
        </div>

        {/* Citizen Re-verification Banner Prompt */}
        {awaitingVerificationCount > 0 && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/80 to-teal-950/80 border-2 border-emerald-500/50 shadow-[0_0_24px_rgba(16,185,129,0.25)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-pulse">
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-emerald-400 text-2xl shrink-0 mt-0.5">
                rate_review
              </span>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 block">
                  {awaitingVerificationCount} Resolution Verification(s) Pending
                </span>
                <p className="text-xs text-white/90 mt-0.5 font-medium leading-relaxed">
                  Government officers uploaded Before & After resolution photos for your ticket. Click to verify work and close the ticket!
                </p>
              </div>
            </div>

            <button
              onClick={() => setSelectedStatus("Awaiting Citizen Verification")}
              className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all cursor-pointer shadow-lg shrink-0 text-center"
            >
              Verify Resolution Proofs →
            </button>
          </div>
        )}

        {/* Citizen Impact Badge Section */}
        {showFullImpact && (
          <div className="animate-in fade-in duration-200">
            <CitizenImpactSection issues={issues} user={user} />
          </div>
        )}

        {/* Dedicated Community Impact Section */}
        {(activeTab === "all" || activeTab === "community_impact") && (
          <div className="animate-in fade-in duration-200 pt-2">
            <CommunityImpactSection
              issues={issues}
              onSelectIssue={onSelectIssue}
              onOpenWhatsAppAi={onOpenWhatsAppAi}
            />
          </div>
        )}
      </section>

      {/* Main Grid: Sidebar Filters + Feed (shown on 'all' or 'tickets' tabs) */}
      {(activeTab === "all" || activeTab === "tickets") && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 items-start">
          {/* Mobile Filter Toggle Button */}
          <div className="lg:hidden w-full">
            <button
              type="button"
              onClick={() => setShowMobileSidebar(!showMobileSidebar)}
              className="w-full glass-card p-3 rounded-2xl border border-white/10 flex items-center justify-between text-xs font-black uppercase tracking-wider text-white hover:bg-white/10 transition-colors"
            >
              <span className="flex items-center gap-2">
                <span className="material-symbols-outlined text-orange-400 text-lg">filter_list</span>
                <span>Filter Complaints {activeFilterCount > 0 && `(${activeFilterCount} Active)`}</span>
              </span>
              <span className="flex items-center gap-1 text-[10px] text-orange-400 font-bold">
                {showMobileSidebar ? "Hide Filters ▲" : "Show Filters ▼"}
              </span>
            </button>
          </div>

          {/* Sidebar Filters */}
          <aside
            className={`glass-card rounded-2xl p-4 border border-white/10 space-y-4 ${
              showMobileSidebar ? "block" : "hidden lg:block"
            }`}
          >
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <span className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                <span className="material-symbols-outlined text-orange-400 text-base">filter_list</span>
                Filter Complaints
              </span>
              {activeFilterCount > 0 && (
                <button
                  onClick={handleResetFilters}
                  className="text-[10px] text-orange-400 font-bold hover:underline cursor-pointer"
                >
                  Clear All
                </button>
              )}
            </div>

            {/* Search Filter */}
            <div className="space-y-1">
              <label className="text-[9px] font-black text-white/50 uppercase tracking-widest block">
                Search Keyword / Ticket ID
              </label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ticket # or area..."
                className="w-full glass-input rounded-xl px-3 py-2 text-xs text-white placeholder-white/30 focus:outline-none focus:border-orange-500"
              />
            </div>

            {/* Category Filter */}
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-white/50 uppercase tracking-widest block">
                Category
              </label>
              <div className="space-y-1">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.value}
                    onClick={() => setSelectedCategory(cat.value)}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-bold transition-all text-left cursor-pointer border ${
                      selectedCategory === cat.value
                        ? "bg-orange-500/20 text-orange-400 border-orange-500/40"
                        : "bg-white/5 text-white/70 border-transparent hover:bg-white/10"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-sm">{cat.icon}</span>
                      <span>{cat.label}</span>
                    </span>
                    {selectedCategory === cat.value && <span className="text-xs font-bold">✓</span>}
                  </button>
                ))}
              </div>
            </div>

            {/* Priority Level Filter */}
            <div className="space-y-1.5 pt-2 border-t border-white/10">
              <label className="text-[9px] font-black text-white/50 uppercase tracking-widest block">
                Priority
              </label>
              <div className="space-y-1">
                {PRIORITIES.map((p) => (
                  <button
                    key={p.value}
                    onClick={() => setSelectedPriority(p.value)}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-bold transition-all text-left cursor-pointer border ${
                      selectedPriority === p.value
                        ? "bg-orange-500/20 text-orange-400 border-orange-500/40"
                        : "bg-white/5 text-white/70 border-transparent hover:bg-white/10"
                    }`}
                  >
                    <span className={p.color}>{p.label}</span>
                    {selectedPriority === p.value && <span className="text-xs font-bold">✓</span>}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Complaints Feed Column */}
          <div className="lg:col-span-3 space-y-5">
            <ResolutionTrendChart />

            <DepartmentPerformanceChart issues={issues} />

            <div className="space-y-4">
              {/* Header with Title, Archive Tabs & Grid/List Toggles */}
              <div className="bg-slate-900/80 p-3.5 sm:p-4 rounded-2xl border border-white/10 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm sm:text-base font-black uppercase tracking-wider flex items-center gap-2">
                      <span className="material-symbols-outlined text-orange-400">list_alt</span>
                      <span>
                        {archiveView === "archived"
                          ? "Archived Complaints (காப்பகப்படுத்தியவை)"
                          : "My Grievance Tickets (என் புகார்கள்)"}
                        {" "}({filteredIssues.length})
                      </span>
                    </h2>
                    <p className="text-[11px] text-white/50">
                      {archiveView === "archived"
                        ? "Swipe right to unarchive or restore to active feed"
                        : "Swipe right to archive, swipe left to delete from list"}
                    </p>
                  </div>

                  {/* Grid to List Layout Switcher */}
                  <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 shrink-0 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setLayoutMode("grid")}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                        layoutMode === "grid"
                          ? "bg-orange-500 text-black shadow-[0_0_12px_rgba(249,115,22,0.4)]"
                          : "text-white/60 hover:text-white"
                      }`}
                    >
                      <span className="material-symbols-outlined text-sm">grid_view</span>
                      <span>Grid</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLayoutMode("list")}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                        layoutMode === "list"
                          ? "bg-orange-500 text-black shadow-[0_0_12px_rgba(249,115,22,0.4)]"
                          : "text-white/60 hover:text-white"
                      }`}
                    >
                      <span className="material-symbols-outlined text-sm">view_list</span>
                      <span>List</span>
                    </button>
                  </div>
                </div>

                {/* Sub-Filter Tabs: Active vs Archived vs All */}
                <div className="flex items-center gap-1.5 pt-2 border-t border-white/10 overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setArchiveView("active")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border shrink-0 ${
                      archiveView === "active"
                        ? "bg-orange-500/20 text-orange-400 border-orange-500/40"
                        : "bg-white/5 text-white/60 border-transparent hover:bg-white/10"
                    }`}
                  >
                    <span className="material-symbols-outlined text-sm">task_alt</span>
                    <span>Active ({activeCount})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setArchiveView("archived")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border shrink-0 ${
                      archiveView === "archived"
                        ? "bg-amber-500/20 text-amber-400 border-amber-500/40"
                        : "bg-white/5 text-white/60 border-transparent hover:bg-white/10"
                    }`}
                  >
                    <span className="material-symbols-outlined text-sm">inventory_2</span>
                    <span>Archived ({archivedCount})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setArchiveView("all")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border shrink-0 ${
                      archiveView === "all"
                        ? "bg-blue-500/20 text-blue-400 border-blue-500/40"
                        : "bg-white/5 text-white/60 border-transparent hover:bg-white/10"
                    }`}
                  >
                    <span className="material-symbols-outlined text-sm">all_inbox</span>
                    <span>All ({activeCount + archivedCount})</span>
                  </button>
                </div>
              </div>

              {/* Mobile Swipe Gesture Helper Banner */}
              {showSwipeHint && (
                <div className="bg-gradient-to-r from-orange-500/10 via-slate-900 to-amber-500/10 p-3 rounded-2xl border border-orange-500/20 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-orange-500/20 text-orange-400 flex items-center justify-center shrink-0 border border-orange-500/30">
                      <span className="material-symbols-outlined text-base">touch_app</span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-extrabold text-white text-[11px] sm:text-xs">
                        👉 Swipe Right to Archive &bull; 👈 Swipe Left to Delete
                      </p>
                      <p className="text-[10px] text-white/60 truncate">
                        வலதுபுறம் ஸ்வைப்: காப்பகம் | இடதுபுறம் ஸ்வைப்: நீக்கு (Tap to open tracking)
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSwipeHint(false)}
                    className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                    title="Dismiss hint"
                  >
                    <span className="material-symbols-outlined text-sm">close</span>
                  </button>
                </div>
              )}

              {filteredIssues.length === 0 ? (
                <div className="glass-card p-8 rounded-2xl text-center border border-white/10">
                  <span className="material-symbols-outlined text-4xl text-white/30 mb-2">
                    {archiveView === "archived" ? "inventory_2" : "search_off"}
                  </span>
                  <p className="text-sm font-bold text-white">
                    {archiveView === "archived"
                      ? "No archived complaints"
                      : "No complaints found"}
                  </p>
                  <p className="text-xs text-white/50 mt-1">
                    {archiveView === "archived"
                      ? "Swipe right on any active ticket to archive it here."
                      : "Try resetting your search query or filters."}
                  </p>
                  {archiveView === "archived" ? (
                    <button
                      onClick={() => setArchiveView("active")}
                      className="mt-3 bg-orange-500 text-black text-xs font-black uppercase tracking-wider px-4 py-2 rounded-xl cursor-pointer"
                    >
                      View Active Complaints
                    </button>
                  ) : (
                    <button
                      onClick={handleResetFilters}
                      className="mt-3 bg-orange-500 text-black text-xs font-black uppercase tracking-wider px-4 py-2 rounded-xl cursor-pointer"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>
              ) : layoutMode === "grid" ? (
                /* GRID LAYOUT VIEW WITH SWIPEABLE CARDS */
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredIssues.map((issue) => (
                    <SwipeableIssueCard
                      key={issue.id}
                      issue={issue}
                      layoutMode="grid"
                      onSelect={() => onSelectIssue(issue)}
                      onArchive={handleArchive}
                      onDelete={handleDelete}
                      onUnarchive={handleUnarchive}
                      isArchivedView={archiveView === "archived" || Boolean(issue.isArchived)}
                    />
                  ))}
                </div>
              ) : (
                /* COMPACT LIST LAYOUT VIEW WITH SWIPEABLE CARDS */
                <div className="space-y-3">
                  {filteredIssues.map((issue) => (
                    <SwipeableIssueCard
                      key={issue.id}
                      issue={issue}
                      layoutMode="list"
                      onSelect={() => onSelectIssue(issue)}
                      onArchive={handleArchive}
                      onDelete={handleDelete}
                      onUnarchive={handleUnarchive}
                      isArchivedView={archiveView === "archived" || Boolean(issue.isArchived)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FLOATING UNDO ACTION TOAST */}
      {undoToast && (
        <div className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md animate-in fade-in slide-in-from-bottom-5 duration-200">
          <div className="bg-[#121826] border border-orange-500/40 shadow-[0_10px_30px_rgba(0,0,0,0.6)] rounded-2xl p-3.5 flex items-center justify-between gap-3 text-white backdrop-blur-xl">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  undoToast.type === "archive"
                    ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                    : "bg-red-500/20 text-red-400 border border-red-500/30"
                }`}
              >
                <span className="material-symbols-outlined text-lg">
                  {undoToast.type === "archive" ? "inventory_2" : "delete"}
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold truncate text-white">{undoToast.message}</p>
                <p className="text-[10px] text-white/60 font-semibold">{undoToast.messageTamil}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleUndo}
                className="bg-orange-500 hover:bg-orange-400 text-black text-xs font-black uppercase tracking-wider px-3.5 py-1.5 rounded-xl cursor-pointer flex items-center gap-1 transition-transform active:scale-95 shadow-md"
              >
                <span className="material-symbols-outlined text-sm">undo</span>
                <span>Undo ({undoTimeLeft}s)</span>
              </button>
              <button
                type="button"
                onClick={() => setUndoToast(null)}
                className="p-1 rounded-lg text-white/40 hover:text-white transition-colors"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>

  );
};
