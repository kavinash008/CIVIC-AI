import React from "react";
import { CivicIssue } from "../types";
import { DEFAULT_ESCALATION_LEVELS } from "../utils/slaEngine";

interface EscalationVisualizationProps {
  issue: CivicIssue;
  compact?: boolean;
}

export const EscalationVisualization: React.FC<EscalationVisualizationProps> = ({
  issue,
  compact = false,
}) => {
  const currentLevel = Math.max(1, Math.min(7, issue.escalationLevel || 1));
  const isResolvedOrClosed =
    issue.status === "Resolved" ||
    issue.status === "Closed" ||
    issue.status === "Verification Pending" ||
    issue.status === "Awaiting Citizen Verification";

  return (
    <div className="w-full bg-[#0d121c]/90 rounded-2xl border border-white/15 p-4 sm:p-6 overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-orange-400 text-lg">account_tree</span>
            <h4 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
              7-Level Time-Bound Escalation Chain
            </h4>
          </div>
          <p className="text-[11px] text-white/60 mt-0.5">
            Non-stoppable SLA countdown. If action is missed, authority escalates automatically.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-white/50 uppercase">Current Stage:</span>
          <span className="px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wide bg-orange-500/20 text-orange-400 border border-orange-500/30">
            Level {currentLevel} of 7
          </span>
        </div>
      </div>

      {/* Escalation Path Cards / Chain */}
      <div className="flex flex-col gap-3 relative">
        {/* Continuous Track Line */}
        <div className="absolute left-6 top-5 bottom-5 w-0.5 bg-white/10 hidden sm:block"></div>

        {DEFAULT_ESCALATION_LEVELS.map((levelConfig) => {
          const isPassed = levelConfig.level < currentLevel;
          const isCurrent = levelConfig.level === currentLevel;
          const isFuture = levelConfig.level > currentLevel;

          let statusBadgeText = "PENDING";
          let statusBadgeClass = "bg-white/5 text-white/40 border-white/10";

          if (isPassed) {
            statusBadgeText = "TIME EXPIRED & ESCALATED";
            statusBadgeClass = "bg-red-500/20 text-red-400 border-red-500/40";
          } else if (isCurrent) {
            if (isResolvedOrClosed) {
              statusBadgeText = "ACTION COMPLETED";
              statusBadgeClass = "bg-emerald-500/20 text-emerald-400 border-emerald-500/40";
            } else if (issue.slaBreached) {
              statusBadgeText = "TIME EXPIRED";
              statusBadgeClass = "bg-red-500/20 text-red-400 border-red-500/40 animate-pulse";
            } else {
              statusBadgeText = "ACTION REQUIRED";
              statusBadgeClass = "bg-orange-500/20 text-orange-400 border-orange-500/40 animate-pulse";
            }
          }

          return (
            <div
              key={levelConfig.level}
              className={`relative z-10 transition-all duration-300 rounded-xl p-3 sm:p-4 border ${
                isCurrent
                  ? "bg-orange-500/10 border-orange-500/50 shadow-[0_0_20px_rgba(249,115,22,0.15)] ring-1 ring-orange-500/30"
                  : isPassed
                  ? "bg-black/40 border-red-500/20 opacity-80"
                  : "bg-white/[0.02] border-white/10 opacity-50"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Icon & Title */}
                <div className="flex items-start gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                      isCurrent
                        ? "bg-orange-500 text-black font-black border-orange-400 shadow-md"
                        : isPassed
                        ? "bg-red-500/20 text-red-400 border-red-500/30"
                        : "bg-white/5 text-white/40 border-white/10"
                    }`}
                  >
                    <span className="material-symbols-outlined text-lg">{levelConfig.icon}</span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black uppercase tracking-wider text-white">
                        {levelConfig.title}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-white/70 font-mono">
                        🕒 {levelConfig.defaultSlaHours}h SLA
                      </span>
                    </div>

                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-orange-400/90 font-medium">
                        {levelConfig.authorityName}
                      </span>
                      <span className="text-white/30 text-xs">•</span>
                      <span className="text-[11px] text-white/50">{levelConfig.role}</span>
                    </div>

                    {!compact && (
                      <p className="text-[11px] text-white/60 mt-1 leading-relaxed">
                        {levelConfig.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Status Indicator */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0 pl-12 sm:pl-0">
                  <span
                    className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border tracking-wider ${statusBadgeClass}`}
                  >
                    {statusBadgeText}
                  </span>

                  {isCurrent && !isResolvedOrClosed && (
                    <span className="text-[10px] text-orange-300 font-mono font-bold">
                      {issue.slaBreached ? "🚨 SLA Breach Recorded" : "⏳ Active Accountability Window"}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Note */}
      <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-white/50">
        <span className="flex items-center gap-1.5">
          <span className="material-symbols-outlined text-sm text-emerald-400">verified_user</span>
          Constitutional Anti-Suppression Policy Enforced
        </span>
        <span className="text-[10px] uppercase font-mono text-white/40">CIVIC Core v4.2</span>
      </div>
    </div>
  );
};
