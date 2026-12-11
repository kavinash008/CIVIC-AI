import { PriorityLevel, CivicIssue, EscalationLevelConfig } from "../types";

// Configurable SLA hours based on 0-100 Priority Scale
export const DEFAULT_SLA_HOURS: Record<PriorityLevel, number> = {
  CRITICAL: 12, // 90-100: Immediate action within 12 hours
  EMERGENCY: 12, // 90-100: Immediate action within 12 hours
  HIGH: 24, // 80-89: Action within 24 hours
  MEDIUM: 48, // 70-79: Action within 48 hours
  LOW: 72, // 50-69: Action within 72 hours
  NORMAL: 168, // 0-49: Regular resolution workflow (7 days)
};

// 7-Level Configurable Escalation Hierarchy as specified by prompt
export const DEFAULT_ESCALATION_LEVELS: EscalationLevelConfig[] = [
  {
    level: 1,
    title: "Level 1: Assigned Department Officer",
    role: "Junior Engineer / Field Inspector",
    authorityName: "K. Vignesh (Ward Field Engineer)",
    defaultSlaHours: 12,
    icon: "engineering",
    badgeColor: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    description: "Initial frontline officer responsible for immediate on-site inspection and remedial action.",
  },
  {
    level: 2,
    title: "Level 2: Senior Department Officer / Supervisor",
    role: "Assistant Executive Engineer / Department Supervisor",
    authorityName: "Rajesh Kumar (Senior Exec Engineer)",
    defaultSlaHours: 12,
    icon: "supervisor_account",
    badgeColor: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    description: "Senior zonal supervisor with authority to deploy emergency contractor teams and heavy equipment.",
  },
  {
    level: 3,
    title: "Level 3: Municipal / Local Administrative Authority",
    role: "Zonal Deputy Commissioner / Municipal Engineer",
    authorityName: "Dr. S. Meenakshi (Zonal Commissioner)",
    defaultSlaHours: 24,
    icon: "shield_person",
    badgeColor: "bg-orange-500/20 text-orange-400 border-orange-500/30",
    description: "Administrative authority overlooking municipal budget sanctions, inter-departmental clearances, and zonal accountability.",
  },
  {
    level: 4,
    title: "Level 4: Elected Local Representative / Councillor",
    role: "Ward Councillor / Local Representative",
    authorityName: "Hon. M. Selvam (Ward 112 Councillor)",
    defaultSlaHours: 24,
    icon: "how_to_vote",
    badgeColor: "bg-pink-500/20 text-pink-400 border-pink-500/30",
    description: "Elected public representative who raises civic accountability issues in the Municipal Council.",
  },
  {
    level: 5,
    title: "Level 5: MLA / Higher Administrative Authority",
    role: "Member of Legislative Assembly / District Collector",
    authorityName: "District Collectorate & MLA Office",
    defaultSlaHours: 24,
    icon: "gavel",
    badgeColor: "bg-red-500/20 text-red-400 border-red-500/30",
    description: "District head of administration with statutory powers under Public Safety & Disaster Management Acts.",
  },
  {
    level: 6,
    title: "Level 6: Minister / State-Level Authority",
    role: "Principal Secretary / Department Minister",
    authorityName: "Minister for Municipal Administration & Water Supply",
    defaultSlaHours: 48,
    icon: "account_balance",
    badgeColor: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
    description: "Cabinet-level state authority overseeing state-wide departmental performance and policy execution.",
  },
  {
    level: 7,
    title: "Level 7: Chief Minister / Highest Escalation Authority",
    role: "CM Special Grievance Cell / State Civic Directorate",
    authorityName: "Hon. Chief Minister's Special Redressal Cell",
    defaultSlaHours: 48,
    icon: "stars",
    badgeColor: "bg-purple-500/20 text-purple-300 border-purple-500/40",
    description: "Highest constitutional and executive authority in Tamil Nadu with direct accountability mandate.",
  },
];

// Helper to get escalation role info by level (1 to 7)
export const ESCALATION_ROLES: Record<
  number,
  { title: string; officerRole: string; icon: string; badgeColor: string; authorityName: string }
> = DEFAULT_ESCALATION_LEVELS.reduce((acc, curr) => {
  acc[curr.level] = {
    title: curr.title,
    officerRole: curr.role,
    icon: curr.icon,
    badgeColor: curr.badgeColor,
    authorityName: curr.authorityName,
  };
  return acc;
}, {} as Record<number, { title: string; officerRole: string; icon: string; badgeColor: string; authorityName: string }>);

// Smart Department Assignment Rules
export function mapCategoryToDepartment(category: string, titleAndDesc: string = ""): string {
  const text = `${category} ${titleAndDesc}`.toLowerCase();

  if (text.includes("garbage") || text.includes("waste") || text.includes("trash") || text.includes("dumping") || text.includes("clean") || text.includes("sanitation")) {
    return "Sanitation Department";
  }
  if (text.includes("pothole") || text.includes("road") || text.includes("asphalt") || text.includes("footpath") || text.includes("street") || text.includes("flyover")) {
    return "Roads & Municipal Engineering";
  }
  if (text.includes("electric") || text.includes("wire") || text.includes("transformer") || text.includes("power") || text.includes("shock") || text.includes("current")) {
    return "Electricity Board (TANGEDCO)";
  }
  if (text.includes("light") || text.includes("lamp") || text.includes("darkness") || text.includes("streetlight")) {
    return "Electrical / Municipal Department";
  }
  if (text.includes("water stagnation") || text.includes("drainage") || text.includes("sewer") || text.includes("clog") || text.includes("gutter") || text.includes("mosquito")) {
    return "Drainage / Public Health Department";
  }
  if (text.includes("flood") || text.includes("landslide") || text.includes("inundation") || text.includes("disaster") || text.includes("monsoon") || text.includes("cyclone")) {
    return "Disaster Management & Municipal Dept";
  }
  if (text.includes("water supply") || text.includes("leak") || text.includes("pipeline") || text.includes("drinking water") || text.includes("pipe burst")) {
    return "Water Supply & Sewerage Board (CMWSSB)";
  }
  if (text.includes("traffic") || text.includes("signal") || text.includes("jam") || text.includes("junction") || text.includes("parking")) {
    return "Traffic Police & Transport Dept";
  }
  if (text.includes("bridge") || text.includes("building") || text.includes("wall") || text.includes("structure") || text.includes("infrastructure")) {
    return "Public Infrastructure & Buildings Dept";
  }

  return "Municipal Administration";
}

// Compute Priority Level from 0-100 Score
export function calculatePriorityLevel(score: number): PriorityLevel {
  if (score >= 90) return "CRITICAL";
  if (score >= 80) return "HIGH";
  if (score >= 70) return "MEDIUM";
  if (score >= 50) return "LOW";
  return "NORMAL";
}

// Compute SLA Deadline Timestamp
export function computeSlaDeadline(
  priorityLevel: PriorityLevel,
  fromTimestamp: number = Date.now()
): number {
  const hours = DEFAULT_SLA_HOURS[priorityLevel] || 24;
  return fromTimestamp + hours * 3600 * 1000;
}

// SLA Breach Check and Time Formatter with high precision
export function getSlaStatus(slaDeadline: number) {
  const now = Date.now();
  const diffMs = slaDeadline - now;

  if (diffMs <= 0) {
    const overdueSeconds = Math.floor(Math.abs(diffMs) / 1000);
    const hours = Math.floor(overdueSeconds / 3600);
    const mins = Math.floor((overdueSeconds % 3600) / 60);
    const secs = overdueSeconds % 60;
    return {
      isBreached: true,
      isWarning: false,
      remainingMs: diffMs,
      displayText: `BREACHED BY ${hours}h ${mins}m ${secs}s`,
      shortText: `Overdue +${hours}h ${mins}m`,
      timerFormatted: `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`,
      colorClass: "text-red-400 bg-red-500/20 border-red-500/40",
      urgencyStatus: "OVERDUE",
    };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const isWarning = hours <= 4; // SLA warning threshold (<= 4 hours remaining)

  return {
    isBreached: false,
    isWarning,
    remainingMs: diffMs,
    displayText: `${hours}h ${mins}m ${secs}s remaining`,
    shortText: `${hours}h ${mins}m`,
    timerFormatted: `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`,
    colorClass: isWarning
      ? "text-amber-400 bg-amber-500/20 border-amber-500/40 animate-pulse"
      : "text-emerald-400 bg-emerald-500/20 border-emerald-500/40",
    urgencyStatus: isWarning ? "SLA WARNING" : "ON TRACK",
  };
}

// Multi-Factor Auto Priority Score Calculator (0-100)
export function calculatePriorityScore(params: {
  severity: number; // 0-100
  publicImpact: number; // 0-100
  safetyRisk: number; // 0-100
  affectedPeopleEstimate?: number;
  environmentalImpact?: number;
  infrastructureDamage?: number;
  isSchoolOrHospitalArea?: boolean;
}): number {
  const {
    severity,
    publicImpact,
    safetyRisk,
    environmentalImpact = 50,
    infrastructureDamage = 50,
    isSchoolOrHospitalArea,
  } = params;

  let baseScore = Math.round(
    severity * 0.3 +
    safetyRisk * 0.3 +
    publicImpact * 0.2 +
    environmentalImpact * 0.1 +
    infrastructureDamage * 0.1
  );

  if (isSchoolOrHospitalArea) {
    baseScore = Math.min(100, baseScore + 10);
  }

  return Math.max(1, Math.min(100, baseScore));
}

// Automatic Escalation Check for Issue (advances level from 1 to 7)
export function checkAndApplyAutoEscalation(issue: CivicIssue): CivicIssue {
  if (
    issue.status === "Resolved" ||
    issue.status === "Closed" ||
    issue.status === "Verification Pending" ||
    issue.status === "Awaiting Citizen Verification"
  ) {
    return issue;
  }

  const sla = getSlaStatus(issue.slaDeadline);

  if (sla.isBreached && !issue.slaBreached) {
    const currentLvl = issue.escalationLevel || 1;
    const nextLevel = Math.min(7, currentLvl + 1);
    const roleInfo = ESCALATION_ROLES[nextLevel] || ESCALATION_ROLES[7];

    const escalationEntry = {
      level: nextLevel,
      levelName: roleInfo.title,
      fromOfficer: issue.assignedOfficer || "Assigned Officer",
      toOfficer: roleInfo.authorityName,
      authorityTitle: roleInfo.officerRole,
      reason: `SLA Deadline Breached (${sla.displayText}) without verifiable action proof`,
      timestamp: Date.now(),
      breachDurationMs: Math.abs(sla.remainingMs),
      slaLimitHours: 12,
    };

    const newLogs = [
      {
        id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        action: `🚨 AUTOMATIC ESCALATION TO LEVEL ${nextLevel} (${roleInfo.title.split(':')[1] || roleInfo.title})`,
        actor: "CivicAI SLA Auto-Escalation Engine",
        timestamp: Date.now(),
        oldStatus: issue.status,
        newStatus: "Escalated",
        notes: `Assigned officer did not submit action evidence within time limit. Automatically escalated to ${roleInfo.authorityName} (${roleInfo.officerRole}). Citizen and higher authority notified.`,
      },
      ...(issue.activityLogs || []),
    ];

    return {
      ...issue,
      status: "Escalated",
      slaBreached: true,
      slaBreachedAt: Date.now(),
      escalationLevel: nextLevel,
      assignedOfficer: roleInfo.authorityName,
      assignedOfficerRole: roleInfo.officerRole,
      escalationHistory: [escalationEntry, ...(issue.escalationHistory || [])],
      activityLogs: newLogs,
    };
  }

  return issue;
}

