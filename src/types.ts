export type IssueStatus =
  | "Submitted"
  | "AI Analyzing"
  | "AI Analyzed"
  | "Department Assigned"
  | "Officer Assigned"
  | "Under Review"
  | "In Progress"
  | "Action Taken"
  | "SLA Warning"
  | "Overdue"
  | "Escalated"
  | "Resolution Submitted"
  | "Verification Pending"
  | "Awaiting Citizen Verification"
  | "Reopened"
  | "Resolved"
  | "Closed"
  | "Pending";

export type PriorityLevel = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "NORMAL" | "EMERGENCY";

export interface MapsGroundingLink {
  uri: string;
  title: string;
  snippets?: string[];
}

export interface MapsGroundingResult {
  text: string;
  mapsLinks: MapsGroundingLink[];
  searchQueries?: string[];
  location?: { lat: number; lng: number };
  isRealAI?: boolean;
}

export interface IssueBreakdown {
  severity: number;
  publicImpact: number;
  safetyRisk: number;
  affectedPeopleEstimate?: number;
  environmentalImpact?: number;
  infrastructureDamage?: number;
  urgency?: string;
}

export interface EscalationRecord {
  level: number;
  levelName?: string;
  fromOfficer?: string;
  toOfficer: string;
  authorityTitle?: string;
  reason: string;
  timestamp: number;
  breachDurationMs?: number;
  slaLimitHours?: number;
}

export interface EscalationLevelConfig {
  level: number;
  title: string;
  role: string;
  authorityName: string;
  defaultSlaHours: number;
  icon: string;
  badgeColor: string;
  description: string;
}

export interface ActionProof {
  beforeImageUrl?: string;
  afterImageUrl?: string;
  videoUrl?: string;
  remarks: string;
  submittedAt: number;
  officerName: string;
  officerRole?: string;
  locationConfirmed?: boolean;
  gpsCoordinates?: { lat: number; lng: number };
  documentUrl?: string;
}

export interface CitizenVerification {
  verified: boolean;
  feedback?: string;
  rejectionCount: number;
  verifiedAt?: number;
  proofImageUrl?: string;
  reopenReason?: string;
  reassignedTo?: string;
  reassignedRole?: string;
  reassignedLevel?: number;
  satisfactionScore?: number;
  reopenEvidence?: {
    imageUrl: string;
    submittedAt: number;
    notes?: string;
    reason?: string;
  };
}

export interface ActivityLog {
  id: string;
  action: string;
  actor: string;
  timestamp: number;
  oldStatus?: string;
  newStatus?: string;
  notes?: string;
}

export interface CivicIssue {
  id: string;
  ticketId: string;
  title: string;
  category: string;
  description: string;
  status: IssueStatus;
  priority: PriorityLevel;
  priorityScore: number;
  department: string;
  date: string;
  timestamp: number;
  locationName: string;
  lat: number;
  lng: number;
  imageUrl?: string;
  reporter: string;
  breakdown: IssueBreakdown;
  recommendation: string;
  aiConfidence?: number;

  // Government Accountability & SLA Extensions
  slaDeadline: number; // Timestamp in ms
  initialSlaHours?: number;
  currentLevelSlaHours?: number;
  slaBreached: boolean;
  slaBreachedAt?: number;
  escalationLevel: number; // 1=Assigned Officer, 2=Supervisor, 3=Municipal Admin, 4=Councillor, 5=MLA, 6=Minister, 7=CM
  assignedOfficer?: string;
  assignedOfficerRole?: string;
  escalationHistory?: EscalationRecord[];
  actionProof?: ActionProof;
  citizenVerification?: CitizenVerification;
  activityLogs?: ActivityLog[];

  updates?: {
    date: string;
    text: string;
    author: string;
  }[];
  supportCount?: number;
  citizenPhone?: string;
  whatsAppImpactVerified?: boolean;
  affectedScope?: "individual" | "community" | "critical_ward";
  whatsAppCommunityNotes?: string;
  isArchived?: boolean;
  archivedAt?: number;
  isDeleted?: boolean;
  deletedAt?: number;
}

export interface WhatsAppChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  timestamp: number;
  status?: "sent" | "delivered" | "read";
  suggestedReplies?: string[];
  imageUrl?: string;
  audioNote?: boolean;
  audioDuration?: string;
  voiceTranscript?: string;
  createdTicket?: CivicIssue;
  impactAssessment?: {
    severityLevel?: string;
    affectedScope?: "individual" | "community" | "critical_ward";
    estimatedPeople?: number;
    hazardLevel?: string;
    notes?: string;
  };
}

export interface WhatsAppSession {
  sessionId: string;
  ticketId: string;
  citizenPhone: string;
  issueTitle: string;
  department: string;
  status: "active" | "completed";
  messages: WhatsAppChatMessage[];
  communityImpactVerified?: boolean;
  affectedPeopleEstimate?: number;
  intakeStage?: "AWAITING_INITIAL" | "AWAITING_LOCATION" | "AWAITING_DETAILS" | "AWAITING_IMPACT" | "COMPLETED";
  lastUpdated: number;
}

export interface AIAnalysisResult {
  detectedIssue: string;
  confidence: number;
  recommendedDept: string;
  priorityScore: number;
  priorityLevel: PriorityLevel;
  severity: number;
  publicImpact: number;
  safetyRisk: number;
  affectedPeopleEstimate?: number;
  environmentalImpact?: number;
  infrastructureDamage?: number;
  urgency?: string;
  recommendation: string;
  suggestedSlaHours?: number;
}

export type NavigationTab =
  | "home"
  | "report"
  | "analysis"
  | "dashboard"
  | "map"
  | "login"
  | "admin"
  | "transparency";

export type UserRole = "citizen" | "official" | "admin";

export interface UserProfile {
  name: string;
  email: string;
  mobile: string;
  avatarUrl: string;
  role: UserRole;
  isLoggedIn: boolean;
  department?: string;
  departmentTamil?: string;
  designation?: string;
  employeeId?: string;
  jurisdiction?: string;
  badge?: string;
  district?: string;
  address?: string;
  pincode?: string;
  bio?: string;
  // Citizen Authentication & Verification
  authMethod?: "mobile_otp" | "digilocker" | "department_credentials";
  isAadhaarVerified?: boolean;
  aadhaarNumberMasked?: string;
  digilockerDocId?: string;
  gender?: string;
  verifiedAt?: number;
  earnedBadges?: string[];
  impactScore?: number;
  citizenLevel?: number;
}

export interface DepartmentAuthorityAccount {
  id: string;
  name: string;
  designation: string;
  department: string;
  departmentTamil: string;
  email: string;
  employeeId: string;
  role: UserRole;
  jurisdiction: string;
  jurisdictionTamil: string;
  badge: string;
  color: string;
  icon: string;
  activeTickets?: number;
}


export interface RoutingRule {
  id: string;
  category: string;
  department: string;
  defaultSlaHours: number;
  escalationThresholdHours?: number;
}

export interface APISetting {
  id: string;
  name: string;
  statusText: string;
  active: boolean;
  isError?: boolean;
}

export interface OfficerAccountabilityMetric {
  officerId: string;
  name?: string;
  officerName?: string;
  role: string;
  department: string;
  ward?: string;
  assignedCount?: number;
  assignedComplaints?: number;
  resolvedCount?: number;
  resolvedComplaints?: number;
  overdueCount?: number;
  overdueComplaints?: number;
  escalatedCount?: number;
  slaCompliancePercentage?: number;
  slaComplianceRate?: number;
  avgResponseTimeHours?: number;
  avgResolutionTimeHours?: number;
  averageResolutionHours?: number;
  citizenSatisfactionScore?: number;
  satisfactionScore?: number;
  ratingBadge?: string;
  reopenedCount?: number;
  status?: string;
}

export interface DepartmentPerformance {
  departmentName: string;
  totalAssigned: number;
  resolvedCount: number;
  inProgressCount: number;
  slaBreachedCount: number;
  escalatedCount: number;
  resolutionRate: number; // percentage
  slaComplianceRate: number; // percentage
  avgResolutionTimeHours: number;
  citizenSatisfactionScore: number; // out of 5
  reopenRate: number; // percentage
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
  type:
    | "sla_warning"
    | "escalation"
    | "action_proof"
    | "verification_needed"
    | "reopened"
    | "resolved"
    | "info";
  ticketId?: string;
}

export interface CategoryEscalationTier {
  tierLevel: number;
  title: string;
  role: string;
  authorityName: string;
  durationHours: number;
  notificationChannels: string[];
  actionMandate: string;
  penaltyWarning?: string;
  autoEscalateOnBreach: boolean;
}

export interface CategorySlaConfig {
  id: string;
  categoryName: string;
  shortCode: string;
  icon: string;
  department: string;
  baseSlaHours: number;
  prioritySlaHours: {
    CRITICAL: number;
    HIGH: number;
    MEDIUM: number;
    LOW: number;
  };
  warningThresholdPercent: number;
  escalationChain: CategoryEscalationTier[];
  autoEscalationEnabled: boolean;
  statutoryActReference?: string;
  lastModifiedBy?: string;
  lastModifiedAt?: number;
  description?: string;
  isActive: boolean;
}

export interface CentralConfigObject {
  globalSlaConfig: AdminSlaConfig;
  categoryConfigs: Record<string, CategorySlaConfig>;
  availableEscalationRoles: EscalationLevelConfig[];
  lastSavedAt: number;
  lastSavedBy: string;
  version: string;
}

export interface AdminSlaConfig {
  criticalSlaHours: number; // e.g. 12h
  highSlaHours: number; // e.g. 24h
  mediumSlaHours: number; // e.g. 48h
  lowSlaHours: number; // e.g. 72h
  normalSlaHours: number; // e.g. 168h
  autoEscalationEnabled: boolean;
  warningThresholdHours: number;
  escalationLevels: EscalationLevelConfig[];
}
