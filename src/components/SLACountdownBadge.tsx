import React, { useState, useEffect } from "react";
import { getSlaStatus } from "../utils/slaEngine";

interface SLACountdownBadgeProps {
  slaDeadline: number;
  slaBreached?: boolean;
  compact?: boolean;
  escalationLevel?: number;
  showTimerDigital?: boolean;
}

export const SLACountdownBadge: React.FC<SLACountdownBadgeProps> = ({
  slaDeadline,
  slaBreached,
  compact = false,
  escalationLevel,
  showTimerDigital = false,
}) => {
  const [slaInfo, setSlaInfo] = useState(() => getSlaStatus(slaDeadline));

  useEffect(() => {
    const timer = setInterval(() => {
      setSlaInfo(getSlaStatus(slaDeadline));
    }, 1000);

    return () => clearInterval(timer);
  }, [slaDeadline]);

  const levelTag =
    escalationLevel && escalationLevel > 1 ? (
      <span className="bg-purple-500/30 text-purple-300 text-[8px] font-black px-1.5 py-0.5 rounded mr-1">
        L{escalationLevel}
      </span>
    ) : null;

  if (slaBreached || slaInfo.isBreached) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-black uppercase tracking-wider rounded-full border border-red-500/50 bg-red-500/20 text-red-400 shadow-sm animate-pulse ${
          compact ? "px-2 py-0.5 text-[9px]" : "px-3 py-1 text-[10px]"
        }`}
        title="SLA Deadline Breached - Issue Automatically Escalated"
      >
        {levelTag}
        <span className="material-symbols-outlined text-[13px]">alarm_off</span>
        <span>
          {showTimerDigital
            ? `OVERDUE +${slaInfo.timerFormatted}`
            : compact
            ? slaInfo.shortText
            : `🚨 ${slaInfo.displayText}`}
        </span>
      </span>
    );
  }

  if (slaInfo.isWarning) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-extrabold uppercase tracking-wider rounded-full border border-amber-500/50 bg-amber-500/20 text-amber-300 shadow-sm ${
          compact ? "px-2 py-0.5 text-[9px]" : "px-3 py-1 text-[10px]"
        }`}
        title="SLA Warning: Approaching deadline"
      >
        {levelTag}
        <span className="material-symbols-outlined text-[13px] animate-bounce">warning</span>
        <span>
          {showTimerDigital
            ? `⚠️ ${slaInfo.timerFormatted}`
            : compact
            ? slaInfo.shortText
            : `⏳ WARNING: ${slaInfo.displayText}`}
        </span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-bold uppercase tracking-wider rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 ${
        compact ? "px-2 py-0.5 text-[9px]" : "px-3 py-1 text-[10px]"
      }`}
    >
      {levelTag}
      <span className="material-symbols-outlined text-[13px]">schedule</span>
      <span>
        {showTimerDigital
          ? `⏱️ ${slaInfo.timerFormatted}`
          : compact
          ? slaInfo.shortText
          : `SLA: ${slaInfo.displayText}`}
      </span>
    </span>
  );
};

