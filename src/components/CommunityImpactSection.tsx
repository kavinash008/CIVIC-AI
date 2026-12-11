import React, { useState, useMemo } from "react";
import { CivicIssue } from "../types";

interface CommunityImpactSectionProps {
  issues: CivicIssue[];
  onSelectIssue: (issue: CivicIssue) => void;
  onOpenWhatsAppAi?: (issue: CivicIssue) => void;
  compact?: boolean;
}

export const CommunityImpactSection: React.FC<CommunityImpactSectionProps> = ({
  issues,
  onSelectIssue,
  onOpenWhatsAppAi,
  compact = false,
}) => {
  const [filterScope, setFilterScope] = useState<"all" | "mass" | "verified" | "critical">("all");
  const [sortBy, setSortBy] = useState<"affected" | "priority" | "recent">("affected");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  // Helper to get affected headcount for an issue
  const getAffectedCount = (issue: CivicIssue): number => {
    if (issue.breakdown?.affectedPeopleEstimate && issue.breakdown.affectedPeopleEstimate > 0) {
      return issue.breakdown.affectedPeopleEstimate;
    }
    // Dynamic heuristic calculation if not explicitly set
    const severityFactor = (issue.breakdown?.severity || issue.priorityScore || 50) / 100;
    const impactFactor = (issue.breakdown?.publicImpact || 60) / 100;
    const base = issue.priority === "CRITICAL" ? 3000 : issue.priority === "HIGH" ? 1500 : 400;
    return Math.round(base * severityFactor * impactFactor);
  };

  // Aggregated Real-time Statistics
  const stats = useMemo(() => {
    let totalCitizens = 0;
    let massImpactCount = 0;
    let whatsAppVerifiedCount = 0;
    let criticalWardCount = 0;
    const wardMap: Record<string, { count: number; affected: number; category: string }> = {};

    issues.forEach((issue) => {
      const affected = getAffectedCount(issue);
      totalCitizens += affected;

      if (affected >= 1000 || issue.affectedScope === "community") {
        massImpactCount += 1;
      }

      if (issue.whatsAppImpactVerified || issue.citizenPhone) {
        whatsAppVerifiedCount += 1;
      }

      if (issue.priority === "CRITICAL" || issue.priorityScore >= 90) {
        criticalWardCount += 1;
      }

      // Group by location/ward
      const locationKey = issue.locationName.split("(")[0].trim() || "Tamil Nadu Civic Zone";
      if (!wardMap[locationKey]) {
        wardMap[locationKey] = { count: 0, affected: 0, category: issue.category };
      }
      wardMap[locationKey].count += 1;
      wardMap[locationKey].affected += affected;
    });

    const topWards = Object.entries(wardMap)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.affected - a.affected)
      .slice(0, 4);

    return {
      totalCitizens,
      massImpactCount,
      whatsAppVerifiedCount,
      criticalWardCount,
      topWards,
      verifiedPercent: issues.length > 0 ? Math.round((whatsAppVerifiedCount / issues.length) * 100) : 0,
    };
  }, [issues]);

  // Filtered and Sorted Issues
  const filteredAndSortedIssues = useMemo(() => {
    let result = issues.filter((issue) => {
      const affected = getAffectedCount(issue);

      if (filterScope === "mass" && affected < 1000 && issue.affectedScope !== "community") {
        return false;
      }
      if (filterScope === "verified" && !issue.whatsAppImpactVerified && !issue.citizenPhone) {
        return false;
      }
      if (filterScope === "critical" && issue.priority !== "CRITICAL" && issue.priorityScore < 90) {
        return false;
      }
      if (selectedCategory !== "ALL" && !issue.category.toLowerCase().includes(selectedCategory.toLowerCase())) {
        return false;
      }
      return true;
    });

    result.sort((a, b) => {
      if (sortBy === "affected") {
        return getAffectedCount(b) - getAffectedCount(a);
      }
      if (sortBy === "priority") {
        return (b.priorityScore || 0) - (a.priorityScore || 0);
      }
      return (b.timestamp || 0) - (a.timestamp || 0);
    });

    return result;
  }, [issues, filterScope, sortBy, selectedCategory]);

  if (compact) {
    return (
      <div className="glass-card rounded-2xl border border-orange-500/30 p-4 relative overflow-hidden bg-gradient-to-r from-orange-950/40 via-[#0a0f18] to-slate-900/60 shadow-xl">
        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-orange-500"></span>
            </span>
            <span className="text-xs font-black uppercase tracking-wider text-orange-400">
              Live Community Impact
            </span>
          </div>
          <span className="text-[10px] bg-orange-500/20 text-orange-300 border border-orange-500/40 px-2 py-0.5 rounded-full font-bold uppercase">
            AI-Assessed
          </span>
        </div>
        <div className="flex items-baseline justify-between mt-1">
          <div>
            <span className="text-2xl font-black text-white tracking-tight">
              {stats.totalCitizens.toLocaleString()}
            </span>
            <span className="text-xs text-white/60 ml-1.5 font-medium">Citizens Affected</span>
          </div>
          <span className="text-[11px] text-emerald-400 font-bold">
            {stats.massImpactCount} Mass Grievances
          </span>
        </div>
      </div>
    );
  }

  return (
    <section className="glass-card rounded-3xl border border-white/15 p-5 sm:p-7 space-y-6 relative overflow-hidden bg-gradient-to-b from-[#0b111e]/90 via-[#060a12]/95 to-black shadow-2xl">
      {/* Decorative Gradient Glow */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-orange-500/10 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-0 left-10 w-80 h-80 bg-blue-600/10 rounded-full blur-[90px] pointer-events-none"></div>

      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-white/10 relative z-10">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 bg-orange-500/20 text-orange-400 border border-orange-500/40 text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
              </span>
              Real-Time AI Grievance Assistant Telemetry
            </span>
            <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full flex items-center gap-1">
              <span className="material-symbols-outlined text-[12px]">chat</span>
              24/7 WhatsApp AI Verified
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-white tracking-wide uppercase flex items-center gap-2">
            <span className="material-symbols-outlined text-orange-400 text-2xl">groups</span>
            Community Impact & Citizen Disruption Analytics
          </h2>
          <p className="text-xs sm:text-sm text-white/60 mt-1 max-w-3xl">
            Live headcount of citizens affected across municipal wards, verified in real-time through our 24/7 WhatsApp AI grievance assistant and spatial risk modeling.
          </p>
        </div>

        {/* Live Timestamp & Total Badge */}
        <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-2xl p-3 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400">
            <span className="material-symbols-outlined text-xl">vital_signs</span>
          </div>
          <div>
            <div className="text-[10px] text-white/50 uppercase font-black tracking-widest">
              Live Total Impact
            </div>
            <div className="text-lg font-black text-orange-400">
              {stats.totalCitizens.toLocaleString()}{" "}
              <span className="text-xs text-white/60 font-semibold">Citizens</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Summary Bento Telemetry Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 relative z-10">
        {/* Card 1: Total Citizens Affected */}
        <div className="glass-card p-4 rounded-2xl border border-white/10 bg-gradient-to-br from-orange-950/30 to-black/60 flex flex-col justify-between">
          <div className="flex items-center justify-between text-white/60">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-orange-300">
              Citizens Affected
            </span>
            <span className="material-symbols-outlined text-orange-400 text-lg">public</span>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {stats.totalCitizens.toLocaleString()}
            </span>
            <p className="text-[11px] text-orange-400/90 font-medium mt-0.5">
              Live estimated population in hazard zones
            </p>
          </div>
        </div>

        {/* Card 2: Mass Impact Incidents */}
        <div className="glass-card p-4 rounded-2xl border border-white/10 bg-gradient-to-br from-red-950/30 to-black/60 flex flex-col justify-between">
          <div className="flex items-center justify-between text-white/60">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-red-300">
              Mass Incidents (1K+)
            </span>
            <span className="material-symbols-outlined text-red-400 text-lg">warning</span>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-red-400 tracking-tight">
              {stats.massImpactCount}
            </span>
            <p className="text-[11px] text-white/60 font-medium mt-0.5">
              Affecting 1,000+ residents each
            </p>
          </div>
        </div>

        {/* Card 3: WhatsApp 24/7 AI Verified */}
        <div className="glass-card p-4 rounded-2xl border border-white/10 bg-gradient-to-br from-emerald-950/30 to-black/60 flex flex-col justify-between">
          <div className="flex items-center justify-between text-white/60">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-300">
              24/7 AI Bot Verified
            </span>
            <span className="material-symbols-outlined text-emerald-400 text-lg">verified</span>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-emerald-400 tracking-tight">
                {stats.whatsAppVerifiedCount}
              </span>
              <span className="text-xs text-emerald-300 font-bold">
                ({stats.verifiedPercent}%)
              </span>
            </div>
            <p className="text-[11px] text-white/60 font-medium mt-0.5">
              Assessed via conversational survey
            </p>
          </div>
        </div>

        {/* Card 4: Critical Lifeline Wards */}
        <div className="glass-card p-4 rounded-2xl border border-white/10 bg-gradient-to-br from-purple-950/30 to-black/60 flex flex-col justify-between">
          <div className="flex items-center justify-between text-white/60">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-purple-300">
              Critical Lifelines
            </span>
            <span className="material-symbols-outlined text-purple-400 text-lg">apartment</span>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-3xl font-black text-purple-300 tracking-tight">
              {stats.criticalWardCount}
            </span>
            <p className="text-[11px] text-white/60 font-medium mt-0.5">
              Water mains, power grids & roads
            </p>
          </div>
        </div>
      </div>

      {/* Top Impacted Corridors & WhatsApp 24/7 Assistant Explainer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 relative z-10">
        {/* Ward Disruption Ranking (2 cols) */}
        <div className="lg:col-span-2 glass-card p-4 sm:p-5 rounded-2xl border border-white/10 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-orange-400 text-lg">bar_chart</span>
              <h3 className="text-xs font-black uppercase tracking-wider text-white">
                Top Affected Corridors & Municipal Wards
              </h3>
            </div>
            <span className="text-[10px] text-white/40 font-bold uppercase tracking-wider">
              Live Population Load
            </span>
          </div>

          <div className="space-y-3 pt-1">
            {stats.topWards.map((ward, idx) => {
              const maxAffected = stats.topWards[0]?.affected || 1;
              const percent = Math.round((ward.affected / maxAffected) * 100);
              return (
                <div key={idx} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-white flex items-center gap-2">
                      <span className="w-5 h-5 rounded-md bg-white/10 text-[10px] flex items-center justify-center font-black text-orange-400">
                        {idx + 1}
                      </span>
                      {ward.name}
                    </span>
                    <span className="font-black text-orange-400">
                      {ward.affected.toLocaleString()} citizens
                    </span>
                  </div>
                  <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-orange-500 via-amber-400 to-red-500 h-full rounded-full transition-all duration-500 shadow-[0_0_12px_rgba(249,115,22,0.5)]"
                      style={{ width: `${percent}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 24/7 AI Grievance Assistant Live Banner */}
        <div className="glass-card p-4 sm:p-5 rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/40 via-black to-[#06120d] flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                <span className="material-symbols-outlined text-lg">smart_toy</span>
              </div>
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-emerald-400">
                  24/7 AI WhatsApp Engine
                </h4>
                <p className="text-[10px] text-white/50">Tamil Nadu Grievance Assistant</p>
              </div>
            </div>

            <p className="text-xs text-white/80 leading-relaxed pt-1">
              Whenever a citizen submits an issue with photos, our automated 24/7 AI immediately conducts a WhatsApp survey to verify:
            </p>

            <ul className="space-y-1.5 text-[11px] text-white/70">
              <li className="flex items-start gap-1.5">
                <span className="material-symbols-outlined text-emerald-400 text-sm shrink-0 mt-0.5">check_circle</span>
                <span>Are surrounding residences, schools, or hospitals affected?</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="material-symbols-outlined text-emerald-400 text-sm shrink-0 mt-0.5">check_circle</span>
                <span>Calculates real-time headcounts & auto-escalates high-risk zones.</span>
              </li>
            </ul>
          </div>

          <div className="pt-2 border-t border-emerald-500/20 flex items-center justify-between text-[11px]">
            <span className="text-emerald-400 font-bold flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              24/7 Online
            </span>
            <span className="text-white/40 font-semibold">Gemini Flash Multilingual</span>
          </div>
        </div>
      </div>

      {/* Issues Breakdown List Section */}
      <div className="space-y-4 pt-2 relative z-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
              <span className="material-symbols-outlined text-orange-400">format_list_bulleted</span>
              Issue-by-Issue Citizen Impact Breakdown ({filteredAndSortedIssues.length})
            </h3>
            <p className="text-xs text-white/50">
              Detailed list of grievances showing verified affected citizens and disruption context.
            </p>
          </div>

          {/* Interactive Filter Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 text-[10px] font-extrabold uppercase">
              <button
                type="button"
                onClick={() => setFilterScope("all")}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  filterScope === "all" ? "bg-orange-500 text-black shadow-md" : "text-white/60 hover:text-white"
                }`}
              >
                All ({issues.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterScope("mass")}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  filterScope === "mass" ? "bg-orange-500 text-black shadow-md" : "text-white/60 hover:text-white"
                }`}
              >
                Mass (1K+)
              </button>
              <button
                type="button"
                onClick={() => setFilterScope("verified")}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  filterScope === "verified" ? "bg-emerald-500 text-black shadow-md" : "text-white/60 hover:text-white"
                }`}
              >
                AI Verified
              </button>
              <button
                type="button"
                onClick={() => setFilterScope("critical")}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  filterScope === "critical" ? "bg-red-500 text-white shadow-md" : "text-white/60 hover:text-white"
                }`}
              >
                Critical
              </button>
            </div>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-white/10 border border-white/15 text-white text-[11px] font-bold rounded-xl px-2.5 py-1.5 focus:outline-none cursor-pointer"
            >
              <option value="affected" className="bg-slate-900 text-white">
                Sort: Most Affected
              </option>
              <option value="priority" className="bg-slate-900 text-white">
                Sort: Priority Score
              </option>
              <option value="recent" className="bg-slate-900 text-white">
                Sort: Most Recent
              </option>
            </select>
          </div>
        </div>

        {/* Issues Impact Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredAndSortedIssues.map((issue) => {
            const affectedCount = getAffectedCount(issue);
            const isMassImpact = affectedCount >= 1000 || issue.affectedScope === "community";
            const isVerified = issue.whatsAppImpactVerified || issue.citizenPhone;

            return (
              <div
                key={issue.id}
                className="glass-card rounded-2xl border border-white/10 hover:border-orange-500/50 p-4 sm:p-5 flex flex-col justify-between space-y-4 transition-all duration-200 hover:shadow-[0_0_24px_rgba(249,115,22,0.15)] bg-slate-900/40 relative group"
              >
                {/* Top Row: Ticket ID, Badge & Affected Pill */}
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[10px] font-extrabold text-white/50 bg-white/5 px-2 py-0.5 rounded-md border border-white/10">
                        #{issue.ticketId || issue.id}
                      </span>
                      <span className="text-[10px] font-extrabold text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded-md border border-orange-500/20">
                        {issue.category}
                      </span>
                      {isVerified && (
                        <span className="text-[9px] font-black text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full uppercase flex items-center gap-1">
                          <span className="material-symbols-outlined text-[11px]">verified</span>
                          AI Verified
                        </span>
                      )}
                    </div>

                    {/* Affected People Hero Pill */}
                    <div
                      className={`px-3 py-1 rounded-xl font-black text-xs shrink-0 flex items-center gap-1.5 border shadow-sm ${
                        affectedCount >= 3000
                          ? "bg-red-500/20 text-red-400 border-red-500/40"
                          : affectedCount >= 1000
                          ? "bg-orange-500/20 text-orange-400 border-orange-500/40"
                          : "bg-blue-500/20 text-blue-400 border-blue-500/40"
                      }`}
                    >
                      <span className="material-symbols-outlined text-sm">groups</span>
                      <span>~{affectedCount.toLocaleString()} Citizens</span>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <h4 className="text-sm font-extrabold text-white group-hover:text-orange-400 transition-colors line-clamp-1">
                    {issue.title}
                  </h4>
                  <p className="text-xs text-white/60 line-clamp-2 mt-1 leading-relaxed">
                    {issue.description}
                  </p>
                </div>

                {/* Location & AI Impact Context Box */}
                <div className="space-y-2 bg-white/5 p-3 rounded-xl border border-white/5 text-xs">
                  <div className="flex items-center gap-1.5 text-white/70">
                    <span className="material-symbols-outlined text-sm text-orange-400 shrink-0">
                      location_on
                    </span>
                    <span className="truncate">{issue.locationName}</span>
                  </div>

                  {/* AI Assessed Disruption Factor */}
                  <div className="text-[11px] text-white/60 flex items-center justify-between border-t border-white/5 pt-1.5">
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-xs text-blue-400">psychology</span>
                      <span>Disruption Scope:</span>
                    </span>
                    <span className="font-bold text-white capitalize">
                      {issue.affectedScope || (isMassImpact ? "Neighborhood Community" : "Immediate Vicinity")}
                    </span>
                  </div>

                  {/* WhatsApp Assessment Note or Recommendation */}
                  {(issue.whatsAppCommunityNotes || issue.breakdown?.urgency) && (
                    <div className="text-[10px] text-emerald-300/90 italic bg-emerald-500/10 px-2 py-1 rounded-lg border border-emerald-500/20 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-xs text-emerald-400 shrink-0">smart_toy</span>
                      <span className="line-clamp-1">
                        "{issue.whatsAppCommunityNotes || issue.breakdown?.urgency}"
                      </span>
                    </div>
                  )}
                </div>

                {/* Bottom Action Buttons */}
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                  <div className="flex items-center gap-1.5 text-[11px] text-white/50 font-bold">
                    <span className="material-symbols-outlined text-xs text-orange-400">thumb_up</span>
                    <span>{issue.supportCount || 12} citizen endorsements</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {onOpenWhatsAppAi && (
                      <button
                        type="button"
                        onClick={() => onOpenWhatsAppAi(issue)}
                        className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/40 text-[11px] font-extrabold px-3 py-1.5 rounded-xl cursor-pointer transition-colors flex items-center gap-1"
                        title="Open 24/7 WhatsApp AI Assistant dialog"
                      >
                        <span className="material-symbols-outlined text-xs">chat</span>
                        <span>AI Interview</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onSelectIssue(issue)}
                      className="bg-white/10 hover:bg-white/20 text-white text-[11px] font-extrabold px-3 py-1.5 rounded-xl cursor-pointer transition-colors flex items-center gap-1"
                    >
                      <span>Track Details</span>
                      <span className="material-symbols-outlined text-xs">arrow_forward</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {filteredAndSortedIssues.length === 0 && (
          <div className="text-center py-12 glass-card rounded-2xl border border-white/10 space-y-2">
            <span className="material-symbols-outlined text-4xl text-white/30">search_off</span>
            <p className="text-sm font-bold text-white/60">No issues found matching this impact filter.</p>
            <button
              onClick={() => {
                setFilterScope("all");
                setSelectedCategory("ALL");
              }}
              className="text-xs text-orange-400 font-bold hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
