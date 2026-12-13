import React, { useEffect, useState } from "react";
import { CivicIssue, UserProfile } from "../types";
import {
  civicOfflineService,
  LOCAL_SAVE_CONFIRMATION_MESSAGE,
  LocalComplaintDetails,
} from "../services/civicOfflineService";
import { SLACountdownBadge } from "./SLACountdownBadge";
import { ESCALATION_ROLES, getSlaStatus } from "../utils/slaEngine";
import { InteractiveTimeline } from "./InteractiveTimeline";
import { EscalationVisualization } from "./EscalationVisualization";
import { ComplaintLocationMapCard } from "./ComplaintLocationMapCard";

interface ComplaintTrackingModalProps {
  issue: CivicIssue | null;
  onClose: () => void;
  onCitizenVerify?: (issueId: string, verified: boolean, feedback?: string) => void;
  onOfficerUploadProof?: (issue: CivicIssue) => void;
  onOpenWhatsAppAi?: (issue: CivicIssue) => void;
  isOfficerRole?: boolean;
  user?: UserProfile;
  onRefreshIssues?: () => void;
}

const REOPEN_REASONS = [
  { id: "poor_quality", label: "Substandard / Poor Quality Repair", icon: "handyman" },
  { id: "incomplete", label: "Work Incomplete / Partial Fix Only", icon: "warning" },
  { id: "wrong_location", label: "Wrong Location Addressed", icon: "wrong_location" },
  { id: "recurred", label: "Issue Recurred or Worsened", icon: "history" },
];

export const ComplaintTrackingModal: React.FC<ComplaintTrackingModalProps> = ({
  issue,
  onClose,
  onCitizenVerify,
  onOfficerUploadProof,
  onOpenWhatsAppAi,
  isOfficerRole = false,
  user,
  onRefreshIssues,
}) => {
  const [reopenFeedback, setReopenFeedback] = useState("");
  const [reopenReasonCategory, setReopenReasonCategory] = useState("poor_quality");
  const [reopenEvidenceImage, setReopenEvidenceImage] = useState<string | null>(null);
  const [isDraggingEvidence, setIsDraggingEvidence] = useState(false);
  const [reopenRating, setReopenRating] = useState(1);
  const [showReopenForm, setShowReopenForm] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [showClosureForm, setShowClosureForm] = useState(false);
  const [closureRemarks, setClosureRemarks] = useState("");
  const [isClosing, setIsClosing] = useState(false);
  const [closureError, setClosureError] = useState<string | null>(null);
  const [showEscalationFlow, setShowEscalationFlow] = useState(true);
  const [localDetails, setLocalDetails] = useState<LocalComplaintDetails | null>(null);

  useEffect(() => {
    if (!issue) {
      setLocalDetails(null);
      return;
    }
    let cancelled = false;
    civicOfflineService
      .getComplaintDetails(issue.id)
      .then((details) => {
        if (!cancelled) setLocalDetails(details);
      })
      .catch(() => {
        if (!cancelled) setLocalDetails(null);
      });
    return () => {
      cancelled = true;
    };
  }, [issue?.id]);

  if (!issue) return null;

  const activeRole = user?.role || "admin";
  const userDept = user?.department || "All Departments";

  const isAdmin = activeRole === "admin";
  const isMatchingDeptHead =
    (activeRole === "official" || activeRole === "admin") &&
    (!userDept || userDept === "All Departments" || userDept.toLowerCase() === issue.department.toLowerCase());

  const canCloseComplaint = isAdmin || isMatchingDeptHead;

  const currentLevelNum = Math.max(1, Math.min(7, issue.escalationLevel || 1));
  const nextLevelNum = Math.min(7, currentLevelNum + 1);
  const escalationRoleInfo = ESCALATION_ROLES[currentLevelNum] || ESCALATION_ROLES[1];
  const nextEscalationRoleInfo = ESCALATION_ROLES[nextLevelNum] || ESCALATION_ROLES[7];
  const slaStatus = getSlaStatus(issue.slaDeadline);

  const handleEvidenceFileChange = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      setReopenEvidenceImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleCloseComplaintSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsClosing(true);
    setClosureError(null);

    try {
      const res = await fetch(`/api/issues/${issue.id}/close`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: activeRole,
          department: userDept,
          closedBy: user?.name ? `${user.name} (${isAdmin ? 'Admin' : 'Department Head'})` : (isAdmin ? "State Admin Authority" : `Department Head (${issue.department})`),
          closureRemarks: closureRemarks || "Complaint officially verified and closed by authorized authority.",
        }),
      });

      const data = await res.json();
      if (data.success) {
        if (onRefreshIssues) onRefreshIssues();
        onClose();
      } else {
        setClosureError(data.error || "Failed to close complaint.");
      }
    } catch (err: any) {
      setClosureError("Network error while closing complaint.");
    } finally {
      setIsClosing(false);
    }
  };

  const handleVerifySuccess = () => {
    if (!onCitizenVerify) return;
    setIsVerifying(true);
    setTimeout(() => {
      onCitizenVerify(issue.id, true, "Verified fixed on-site by citizen.");
      setIsVerifying(false);
    }, 300);
  };

  const handleReopenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCitizenVerify || !reopenFeedback.trim()) return;

    setIsVerifying(true);
    setTimeout(() => {
      onCitizenVerify(issue.id, false, reopenFeedback);
      setIsVerifying(false);
      setShowReopenForm(false);
    }, 300);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="glass-card w-full max-w-3xl rounded-3xl max-h-[92vh] overflow-y-auto p-5 sm:p-7 shadow-2xl relative border border-white/20 text-white">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 text-white p-2 rounded-full transition-colors cursor-pointer border border-white/10 z-20"
        >
          <span className="material-symbols-outlined text-lg">close</span>
        </button>

        {/* Parcel-Style Live Tracker Banner */}
        <div className="pr-10 mb-5">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="bg-orange-500/20 text-orange-400 border border-orange-500/40 text-[11px] font-black px-3 py-1 rounded-full uppercase tracking-widest font-mono">
              #{issue.ticketId || issue.id}
            </span>

            <span
              className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                issue.priority === "CRITICAL" || issue.priority === "EMERGENCY"
                  ? "bg-red-500/20 text-red-400 border-red-500/50 shadow-sm"
                  : issue.priority === "HIGH"
                  ? "bg-orange-500/20 text-orange-400 border-orange-500/50 shadow-sm"
                  : "bg-blue-500/20 text-blue-400 border-blue-500/50"
              }`}
            >
              {issue.priority} Priority • Score: {issue.priorityScore}/100
            </span>

            <SLACountdownBadge
              slaDeadline={issue.slaDeadline}
              slaBreached={issue.slaBreached}
              escalationLevel={issue.escalationLevel}
              showTimerDigital
            />
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-white tracking-wide">{issue.title}</h2>
          <p className="text-xs text-white/70 mt-1 flex items-center gap-1.5 flex-wrap">
            <span className="material-symbols-outlined text-sm text-orange-400">location_on</span>
            {issue.locationName}
            <span className="text-white/30">•</span>
            <span className="text-white/50">{issue.date}</span>
          </p>

          {/* Reporter Civic Reputation & Earned Badges */}
          <div className="flex items-center gap-2 mt-2 flex-wrap text-xs text-white/70">
            <span className="flex items-center gap-1 font-semibold text-white/80">
              <span className="material-symbols-outlined text-xs text-emerald-400">account_circle</span>
              <span>Citizen Reporter: <strong className="text-white">{issue.reporter || "Verified Citizen"}</strong></span>
            </span>
            {issue.citizenPhone && (
              <span className="text-white/40 text-[10px] font-mono">
                ({issue.citizenPhone})
              </span>
            )}
            <span
              title="Community Hero: Earned by verified civic complaint resolutions in neighborhood"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-500/20 to-yellow-500/10 text-amber-300 border border-amber-400/40 shadow-sm"
            >
              <span className="material-symbols-outlined text-[10px]">stars</span>
              <span>Community Hero</span>
            </span>
            <span
              title="Top Reporter: Submitted 3+ verified public complaints to the portal"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-yellow-500/20 text-yellow-300 border border-yellow-400/40"
            >
              <span className="material-symbols-outlined text-[10px]">campaign</span>
              <span>Top Reporter</span>
            </span>
          </div>
        </div>

        {/* Local SQLite Persistence, Attachments & Status History (Phase 3) */}
        {localDetails && (
          <div className="mb-5 p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-400 text-lg">smartphone</span>
                <span className="text-xs font-black uppercase tracking-wider text-amber-200">
                  {localDetails.complaint.server_status === "NOT_SUBMITTED"
                    ? "Local Device Record — Not Submitted to Government"
                    : `Server Status: ${localDetails.complaint.server_status}`}
                </span>
              </div>
              <span className="text-[10px] font-mono bg-black/40 px-2 py-0.5 rounded text-amber-300 border border-amber-500/30">
                Ref: {localDetails.complaint.reference_id}
              </span>
            </div>

            {localDetails.complaint.server_status === "NOT_SUBMITTED" && (
              <p className="text-xs text-white/80">
                {LOCAL_SAVE_CONFIRMATION_MESSAGE}{" "}
                {localDetails.pendingSync
                  ? `(Sync Queue: ${localDetails.complaint.local_status}, Retries: ${localDetails.pendingSync.retry_count})`
                  : `(Local Status: ${localDetails.complaint.local_status})`}
              </p>
            )}

            {localDetails.attachments.length > 0 && (
              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-white/60 block">
                  Stored Attachments ({localDetails.attachments.length})
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {localDetails.attachments.map((att) =>
                    att.fileMissing || !att.base64Data ? (
                      <div
                        key={att.record.id}
                        className="p-2 rounded-xl bg-red-500/10 border border-red-500/30 text-[10px] text-red-300"
                      >
                        Attachment file missing ({att.record.file_path})
                      </div>
                    ) : (
                      <img
                        key={att.record.id}
                        src={`data:${att.record.mime_type};base64,${att.base64Data}`}
                        alt="Local complaint attachment"
                        className="w-full h-24 object-cover rounded-xl border border-white/15"
                      />
                    )
                  )}
                </div>
              </div>
            )}

            {localDetails.history.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-white/10">
                <span className="text-[10px] font-bold uppercase tracking-wider text-white/60 block">
                  Local Status History
                </span>
                <div className="space-y-1">
                  {localDetails.history.map((h) => (
                    <div
                      key={h.id}
                      className="text-[11px] text-white/80 flex items-center justify-between gap-2 bg-black/30 px-2.5 py-1.5 rounded-lg"
                    >
                      <span>
                        <strong className="text-amber-300">{h.new_status}</strong>
                        {h.remarks ? ` — ${h.remarks}` : ""}
                      </span>
                      <span className="text-[10px] text-white/40 font-mono shrink-0">
                        {new Date(h.created_at).toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Live Parcel-Style Accountability Meter (only when submitted to real backend) */}
        {(!localDetails || localDetails.complaint.server_status !== "NOT_SUBMITTED") && (
        <div className="mb-5 bg-gradient-to-br from-slate-900/90 to-blue-950/40 p-4 rounded-2xl border border-white/15">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="bg-black/40 p-2.5 rounded-xl border border-white/10">
              <span className="text-[9px] font-bold text-white/50 uppercase block">Current Authority</span>
              <span className="text-xs font-black text-white block mt-0.5 truncate">
                {issue.assignedOfficer || escalationRoleInfo.authorityName}
              </span>
              <span className="text-[9px] text-orange-400 font-medium truncate block">
                {escalationRoleInfo.officerRole}
              </span>
            </div>

            <div className="bg-black/40 p-2.5 rounded-xl border border-white/10">
              <span className="text-[9px] font-bold text-white/50 uppercase block">Escalation Stage</span>
              <span className="text-xs font-black text-purple-400 block mt-0.5">
                Level {currentLevelNum} of 7
              </span>
              <span className="text-[9px] text-white/60 truncate block">{escalationRoleInfo.title.split(':')[1] || escalationRoleInfo.title}</span>
            </div>

            <div className="bg-black/40 p-2.5 rounded-xl border border-white/10">
              <span className="text-[9px] font-bold text-white/50 uppercase block">Time Remaining</span>
              <span className={`text-xs font-mono font-black block mt-0.5 ${slaStatus.isBreached ? 'text-red-400' : 'text-emerald-400'}`}>
                {slaStatus.timerFormatted}
              </span>
              <span className="text-[9px] text-white/60 block">{slaStatus.urgencyStatus}</span>
            </div>

            <div className="bg-black/40 p-2.5 rounded-xl border border-white/10">
              <span className="text-[9px] font-bold text-white/50 uppercase block">Ticket Status</span>
              <span className="text-xs font-black text-emerald-400 uppercase block mt-0.5 truncate">
                {issue.status}
              </span>
              <span className="text-[9px] text-white/60 block">{issue.department}</span>
            </div>
          </div>
        </div>
        )}

        {/* Exact Complaint Location on Interactive Google Map */}
        <ComplaintLocationMapCard issue={issue} />

        {/* 24/7 WhatsApp AI Grievance Assistant Card */}
        <div className="mb-5 p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#075E54] border border-emerald-400/30 flex items-center justify-center text-white shrink-0 shadow">
              <span className="material-symbols-outlined text-xl">chat</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-black uppercase tracking-wider text-emerald-300">
                  24/7 WhatsApp AI Grievance Assistant
                </h4>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              </div>
              <p className="text-[11px] text-white/70">
                {issue.whatsAppImpactVerified
                  ? `Community Verified: ~${issue.breakdown?.affectedPeopleEstimate || 500} people in surrounding area affected`
                  : "Chat 24/7 with Tamil Nadu AI Grievance Bot to calibrate priority & neighborhood impact"}
              </p>
            </div>
          </div>

          {onOpenWhatsAppAi && (
            <button
              onClick={() => onOpenWhatsAppAi(issue)}
              className="bg-[#00a884] hover:bg-[#008f6f] active:scale-95 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-md transition-all cursor-pointer whitespace-nowrap self-stretch sm:self-auto justify-center"
            >
              <span className="material-symbols-outlined text-[16px]">chat</span>
              <span>Chat with 24/7 WhatsApp AI</span>
            </button>
          )}
        </div>

        {/* Toggle Escalation Flow View */}
        <div className="mb-5">
          <button
            onClick={() => setShowEscalationFlow(!showEscalationFlow)}
            className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white transition-all cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <span className="material-symbols-outlined text-orange-400 text-base">account_tree</span>
              <span>7-Level Time-Bound Escalation Flowchart & Hierarchy</span>
            </span>
            <span className="material-symbols-outlined text-sm text-white/60">
              {showEscalationFlow ? "expand_less" : "expand_more"}
            </span>
          </button>

          {showEscalationFlow && (
            <div className="mt-3">
              <EscalationVisualization issue={issue} />
            </div>
          )}
        </div>

        {/* SLA Breach / Escalation Alert Banner */}
        {issue.slaBreached && (
          <div className="mb-4 p-4 rounded-2xl bg-red-500/20 border-2 border-red-500/50 flex items-start gap-3 animate-pulse">
            <span className="material-symbols-outlined text-red-400 text-2xl shrink-0 mt-0.5">
              emergency_home
            </span>
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-red-400 block">
                🚨 SLA DEADLINE BREACHED — AUTOMATICALLY ESCALATED
              </span>
              <p className="text-xs text-white/90 mt-0.5 font-medium leading-relaxed">
                This complaint was automatically escalated to <strong>{escalationRoleInfo.title}</strong> due to SLA deadline expiration without resolution evidence. Responsibility transferred to senior authority.
              </p>
            </div>
          </div>
        )}

        {/* BEFORE & AFTER PROOF INSPECTOR (if action proof exists) */}
        {issue.actionProof ? (
          <div className="mb-5 bg-black/60 p-4 rounded-2xl border border-emerald-500/40">
            <div className="flex items-center justify-between mb-3">
              <span className="text-emerald-400 font-extrabold text-xs uppercase tracking-wider flex items-center gap-1.5">
                <span className="material-symbols-outlined text-base">verified</span>
                Government Officer Action Proof Uploaded
              </span>
              <span className="text-[10px] text-white/50">
                {new Date(issue.actionProof.submittedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <div className="relative rounded-xl overflow-hidden border border-white/15 h-36 bg-black">
                <img
                  src={issue.actionProof.beforeImageUrl || issue.imageUrl}
                  alt="Before"
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-1.5 left-1.5 bg-red-500/90 text-white text-[8px] font-black uppercase px-2 py-0.5 rounded">
                  Before (Issue)
                </span>
              </div>

              <div className="relative rounded-xl overflow-hidden border-2 border-emerald-500 h-36 bg-black">
                <img
                  src={issue.actionProof.afterImageUrl}
                  alt="After"
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-1.5 left-1.5 bg-emerald-500 text-black text-[8px] font-black uppercase px-2 py-0.5 rounded">
                  After (Resolved)
                </span>
              </div>
            </div>

            <div className="bg-white/5 p-3 rounded-xl text-xs text-white/90">
              <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest block mb-0.5">
                Officer Remarks ({issue.actionProof.officerName}):
              </span>
              <p className="italic font-medium text-white/80">"{issue.actionProof.remarks}"</p>
            </div>

            {/* Citizen Rebuttal Evidence Display (If Issue was Reopened with counter-photo) */}
            {issue.citizenVerification?.reopenEvidence?.imageUrl && (
              <div className="mt-3 pt-3 border-t border-red-500/30 bg-red-950/30 -mx-4 -mb-4 p-4 rounded-b-2xl">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-red-400 font-black text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-base">emergency</span>
                    Citizen Rebuttal Evidence (Ground Reality After Work)
                  </span>
                  <span className="text-[10px] text-white/50">
                    {new Date(issue.citizenVerification.reopenEvidence.submittedAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>

                <div className="relative rounded-xl overflow-hidden border-2 border-red-500/60 h-40 bg-black mb-2">
                  <img
                    src={issue.citizenVerification.reopenEvidence.imageUrl}
                    alt="Citizen counter evidence"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 left-2 bg-red-600 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded shadow">
                    Citizen Counter-Evidence
                  </div>
                </div>

                <div className="text-xs text-red-200 bg-black/40 p-2.5 rounded-xl border border-red-500/20">
                  <div className="font-bold text-red-400 text-[10px] uppercase">
                    Reopen Reason: {issue.citizenVerification.reopenReason || "Unresolved"}
                  </div>
                  <p className="mt-0.5 italic">"{issue.citizenVerification.feedback}"</p>
                </div>
              </div>
            )}
          </div>
        ) : issue.imageUrl ? (
          <div className="relative rounded-2xl overflow-hidden mb-4 border border-white/15 h-48 bg-black">
            <img src={issue.imageUrl} alt={issue.title} className="w-full h-full object-cover" />
            <span className="absolute bottom-2 left-2 bg-black/80 text-orange-400 border border-orange-500/30 text-[9px] font-black uppercase px-2.5 py-1 rounded">
              Citizen Complaint Evidence Photo
            </span>
          </div>
        ) : null}

        {/* CITIZEN RE-VERIFICATION ACTION BOX */}
        {(issue.status === "Awaiting Citizen Verification" || issue.status === "Verification Pending" || issue.status === "Resolution Submitted") && onCitizenVerify && (
          <div className="mb-5 p-4 rounded-2xl bg-gradient-to-r from-emerald-950/80 to-teal-950/80 border-2 border-emerald-500/60 shadow-[0_0_25px_rgba(16,185,129,0.2)]">
            <div className="flex items-start gap-3 mb-3">
              <span className="material-symbols-outlined text-emerald-400 text-2xl shrink-0 mt-0.5">
                rate_review
              </span>
              <div>
                <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">
                  Citizen Re-verification Required
                </h3>
                <p className="text-xs text-white/80 mt-0.5 leading-relaxed">
                  The assigned government officer marked this complaint as fixed and submitted proof photos above. Please confirm whether the issue has actually been fixed to your satisfaction.
                </p>
              </div>
            </div>

            {!showReopenForm ? (
              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleVerifySuccess}
                  disabled={isVerifying}
                  className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs uppercase tracking-wider py-3 rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.5)] transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">check_circle</span>
                  ✓ Issue Resolved (Proceed to Closure)
                </button>

                <button
                  type="button"
                  onClick={() => setShowReopenForm(true)}
                  className="flex-1 bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 font-bold text-xs uppercase tracking-wider py-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">cancel</span>
                  ✕ Issue Not Resolved (Submit Evidence & Re-assign)
                </button>
              </div>
            ) : (
              <form onSubmit={handleReopenSubmit} className="mt-4 pt-4 border-t border-red-500/30 space-y-4 text-xs">
                <div className="bg-red-950/40 p-3 rounded-xl border border-red-500/30 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-red-400 text-lg">forward</span>
                    <span className="text-xs font-black text-red-300 uppercase tracking-wider">
                      Re-assignment Target: Level {nextLevelNum} ({nextEscalationRoleInfo.title})
                    </span>
                  </div>
                  <span className="text-[10px] text-white/60 font-mono font-bold">
                    {nextEscalationRoleInfo.authorityName}
                  </span>
                </div>

                {/* Reason Category Selection */}
                <div>
                  <label className="block text-red-300 font-extrabold text-[11px] uppercase tracking-wider mb-2">
                    1. Select Why the Resolution Failed:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {REOPEN_REASONS.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setReopenReasonCategory(cat.id)}
                        className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                          reopenReasonCategory === cat.id
                            ? "bg-red-500 text-white font-black border-red-400 shadow-[0_0_12px_rgba(239,68,68,0.4)]"
                            : "bg-black/40 text-white/80 border-white/10 hover:border-red-500/30"
                        }`}
                      >
                        <span className="material-symbols-outlined text-base shrink-0">{cat.icon}</span>
                        <span className="text-[11px] leading-tight">{cat.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Citizen Detailed Feedback Text */}
                <div>
                  <label className="block text-red-300 font-extrabold text-[11px] uppercase tracking-wider mb-1.5">
                    2. Detailed Citizen Feedback & On-Site Findings:
                  </label>
                  <textarea
                    rows={3}
                    value={reopenFeedback}
                    onChange={(e) => setReopenFeedback(e.target.value)}
                    placeholder="Describe what is still broken or incomplete on-site (e.g., Cold asphalt wash away after 2 hours; pothole depth remains 6 inches; street light still unpowered)..."
                    className="w-full bg-black/60 border border-red-500/40 rounded-xl p-3 text-white placeholder-white/40 focus:outline-none focus:border-red-400 text-xs leading-relaxed"
                    required
                  />
                </div>

                {/* New Counter-Evidence Image Upload */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-red-300 font-extrabold text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-sm">photo_camera</span>
                      3. Upload Fresh Counter-Evidence Photo (Proof of Incompletion):
                    </label>
                    <span className="text-[10px] text-white/50">Optional but recommended</span>
                  </div>

                  {reopenEvidenceImage ? (
                    <div className="relative rounded-2xl overflow-hidden border-2 border-red-500 h-40 bg-black/80">
                      <img src={reopenEvidenceImage} alt="Reopen evidence" className="w-full h-full object-cover" />
                      <div className="absolute top-2 left-2 bg-red-600 text-white text-[9px] font-black uppercase px-2.5 py-1 rounded-md shadow">
                        📸 Citizen Rebuttal Evidence
                      </div>
                      <button
                        type="button"
                        onClick={() => setReopenEvidenceImage(null)}
                        className="absolute top-2 right-2 bg-black/80 hover:bg-red-600 text-white p-1.5 rounded-full transition-colors cursor-pointer"
                        title="Remove image"
                      >
                        <span className="material-symbols-outlined text-sm">close</span>
                      </button>
                    </div>
                  ) : (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingEvidence(true);
                      }}
                      onDragLeave={() => setIsDraggingEvidence(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingEvidence(false);
                        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                          handleEvidenceFileChange(e.dataTransfer.files[0]);
                        }
                      }}
                      className={`border-2 border-dashed rounded-2xl p-4 text-center transition-all cursor-pointer ${
                        isDraggingEvidence
                          ? "border-red-400 bg-red-500/20"
                          : "border-red-500/30 hover:border-red-400/60 bg-black/40"
                      }`}
                      onClick={() => document.getElementById("reopen-evidence-input")?.click()}
                    >
                      <input
                        id="reopen-evidence-input"
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            handleEvidenceFileChange(e.target.files[0]);
                          }
                        }}
                      />
                      <span className="material-symbols-outlined text-red-400 text-2xl mb-1">add_a_photo</span>
                      <p className="text-xs font-bold text-white">Click or Drag & Drop photo of current site condition</p>
                      <p className="text-[10px] text-white/50 mt-0.5">Supports Camera capture, JPG, PNG up to 10MB</p>
                    </div>
                  )}
                </div>

                {/* Rating Bar */}
                <div>
                  <label className="block text-red-300 font-extrabold text-[11px] uppercase tracking-wider mb-1">
                    4. Repair Attempt Quality Rating:
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReopenRating(star)}
                        className={`w-9 h-9 rounded-xl font-black text-sm flex items-center justify-center transition-all cursor-pointer ${
                          reopenRating >= star
                            ? "bg-amber-500 text-black shadow-[0_0_10px_rgba(245,158,11,0.5)]"
                            : "bg-white/10 text-white/40 border border-white/10"
                        }`}
                      >
                        ★
                      </button>
                    ))}
                    <span className="text-xs text-white/60 ml-2 font-medium">
                      {reopenRating === 1 ? "1/5 (Unacceptable / Dangerous)" : `${reopenRating}/5 stars`}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowReopenForm(false)}
                    className="w-full sm:w-auto px-4 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl py-3 text-xs cursor-pointer text-center"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isVerifying || !reopenFeedback.trim()}
                    className="w-full sm:flex-1 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white font-black uppercase text-xs tracking-wider rounded-xl py-3 shadow-[0_0_20px_rgba(239,68,68,0.5)] transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined text-base">forward</span>
                    {isVerifying ? "Re-assigning Ticket..." : `Confirm Reopen & Escalate to Level ${nextLevelNum}`}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* INTERACTIVE STATE TRANSITION TIMELINE */}
        <div className="mb-5">
          <InteractiveTimeline issue={issue} />
        </div>

        {/* Officer Action Button */}
        {isOfficerRole && onOfficerUploadProof && issue.status !== "Resolved" && issue.status !== "Closed" && (
          <div className="mb-4">
            {canCloseComplaint ? (
              <button
                onClick={() => onOfficerUploadProof(issue)}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black text-xs uppercase tracking-wider py-3.5 rounded-xl shadow-[0_0_20px_rgba(37,99,235,0.4)] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-lg">add_a_photo</span>
                Upload Resolution Proof & Request Citizen Verification
              </button>
            ) : (
              <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-3.5 text-center">
                <div className="flex items-center justify-center gap-1.5 text-red-400 font-bold text-xs uppercase mb-1">
                  <span className="material-symbols-outlined text-sm">lock</span>
                  அதிகார வரம்பு கட்டுப்பாடு / Jurisdiction Restricted
                </div>
                <p className="text-[11px] text-white/70">
                  You are logged in as Head of <strong className="text-white">'{userDept}'</strong>. This grievance is assigned to <strong className="text-white">'{issue.department}'</strong>. Only the Head of '{issue.department}' or State Admin can upload resolution proof.
                </p>
              </div>
            )}
          </div>
        )}

        {/* ADMIN & DEPARTMENT HEAD COMPLAINT CLOSURE CONTROL */}
        {issue.status !== "Closed" && (
          <div className="bg-slate-900/90 border border-emerald-500/30 rounded-2xl p-4 mb-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-emerald-400 text-xl">gavel</span>
                <div>
                  <h4 className="text-xs font-black text-white uppercase tracking-wider">
                    Complaint Closure Authority
                  </h4>
                  <p className="text-[10px] text-white/60">
                    Restricted: Only Admin or Head of <span className="text-emerald-400 font-bold">{issue.department}</span> can close this complaint.
                  </p>
                </div>
              </div>

              {canCloseComplaint ? (
                <span className="self-start sm:self-auto bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[9px] font-black uppercase px-2.5 py-1 rounded-full flex items-center gap-1">
                  <span className="material-symbols-outlined text-xs">verified_user</span>
                  {isAdmin ? "System Admin Authorized" : "Dept Head Authorized"}
                </span>
              ) : (
                <span className="self-start sm:self-auto bg-red-500/20 text-red-300 border border-red-500/40 text-[9px] font-black uppercase px-2.5 py-1 rounded-full flex items-center gap-1">
                  <span className="material-symbols-outlined text-xs">lock</span>
                  Closure Restricted
                </span>
              )}
            </div>

            {canCloseComplaint ? (
              !showClosureForm ? (
                <button
                  type="button"
                  onClick={() => setShowClosureForm(true)}
                  className="w-full mt-2 bg-emerald-600 hover:bg-emerald-500 text-black font-black text-xs uppercase tracking-wider py-3 rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.4)] transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-base">check_circle</span>
                  Close Complaint & Sign Off Ticket (Admin / Dept Head)
                </button>
              ) : (
                <form onSubmit={handleCloseComplaintSubmit} className="mt-3 pt-3 border-t border-white/10 space-y-3">
                  <div className="text-xs font-bold text-white">
                    Official Sign-Off & Closure Remarks
                  </div>

                  <textarea
                    value={closureRemarks}
                    onChange={(e) => setClosureRemarks(e.target.value)}
                    placeholder="Enter final closure audit remarks (e.g. On-site inspection verified by Executive Engineer. Work complete.)..."
                    className="w-full bg-black/60 border border-white/20 rounded-xl p-3 text-xs text-white placeholder-white/40 focus:outline-none focus:border-emerald-500 min-h-[70px]"
                    required
                  />

                  {closureError && (
                    <div className="text-[11px] text-red-400 font-bold bg-red-500/10 p-2 rounded-lg border border-red-500/30">
                      {closureError}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onClick={() => setShowClosureForm(false)}
                      className="w-full sm:w-auto px-4 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl py-2.5 cursor-pointer text-center"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isClosing}
                      className="w-full sm:flex-1 bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs uppercase tracking-wider rounded-xl py-2.5 shadow-lg transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-sm">lock_person</span>
                      {isClosing ? "Signing Off & Closing..." : "Confirm & Close Complaint"}
                    </button>
                  </div>
                </form>
              )
            ) : (
              <div className="mt-2 text-[10px] text-white/50 bg-black/40 p-2.5 rounded-xl border border-white/5">
                🔒 You are currently viewing as <span className="text-orange-400 font-bold">{user?.role === "citizen" ? "Citizen" : "Field Officer"}</span> ({user?.department || "General"}). To close this complaint, switch your persona to <span className="text-emerald-400 font-bold">System Admin</span> or <span className="text-emerald-400 font-bold">Head of {issue.department}</span> in the Admin Command Center.
              </div>
            )}
          </div>
        )}

        {/* Close Button */}
        <button
          onClick={onClose}
          className="w-full bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider py-3 rounded-xl transition-all cursor-pointer border border-white/10"
        >
          Close Ticket View
        </button>
      </div>
    </div>
  );
};

