import React, { useEffect, useState } from "react";
import { APIProvider } from "@vis.gl/react-google-maps";
import { Header } from "./components/Header";
import { BottomNav } from "./components/BottomNav";
import { HomeScreen } from "./components/HomeScreen";
import { ReportScreen } from "./components/ReportScreen";
import { AnalysisScreen } from "./components/AnalysisScreen";
import { DashboardScreen } from "./components/DashboardScreen";
import { LiveMapScreen } from "./components/LiveMapScreen";
import { LoginScreen } from "./components/LoginScreen";
import { AdminScreen } from "./components/AdminScreen";
import { ComplaintTrackingModal } from "./components/ComplaintTrackingModal";
import { PublicTransparencyDashboard } from "./components/PublicTransparencyDashboard";
import { DemoSimulationPanel } from "./components/DemoSimulationPanel";
import { ActionProofModal } from "./components/ActionProofModal";
import { WhatsAppAiAssistantModal } from "./components/WhatsAppAiAssistantModal";
import { AIAnalysisResult, CivicIssue, NavigationTab, UserProfile, NotificationItem } from "./types";
import {
  syncAllQueuedReports,
  saveReportToQueue,
  QueuedReport,
} from "./utils/offlineQueue";

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";

export default function App() {
  const [currentTab, setCurrentTab] = useState<NavigationTab>("home");
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [preselectedReportLocation, setPreselectedReportLocation] = useState<{
    lat: number;
    lng: number;
    locationName: string;
  } | null>(null);
  const [issues, setIssues] = useState<CivicIssue[]>([]);
  const [selectedModalIssue, setSelectedModalIssue] = useState<CivicIssue | null>(null);
  const [selectedProofIssue, setSelectedProofIssue] = useState<CivicIssue | null>(null);
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [whatsAppTicketData, setWhatsAppTicketData] = useState<{
    ticketId: string;
    issue?: CivicIssue | null;
    phone: string;
  } | null>(null);

  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: "n1",
      title: "🚨 SLA BREACHED",
      message: "Water Main Ticket #CIV-2026-000184 breached SLA. Auto-escalated to Executive Engineer.",
      timestamp: Date.now() - 3600000,
      read: false,
      type: "escalation",
      ticketId: "CIV-2026-000184",
    },
    {
      id: "n2",
      title: "📸 PROOF UPLOADED",
      message: "Resolution proof photos uploaded for Pothole #CIV-2026-000185. Verification required.",
      timestamp: Date.now() - 7200000,
      read: false,
      type: "action_proof",
      ticketId: "CIV-2026-000185",
    },
  ]);

  const [lastAnalysis, setLastAnalysis] = useState<AIAnalysisResult | null>(null);
  const [lastFormData, setLastFormData] = useState<{
    title: string;
    category: string;
    description: string;
    imageBase64?: string;
    locationName: string;
    lat: number;
    lng: number;
    citizenPhone?: string;
    enableWhatsAppFollowUp?: boolean;
  } | null>(null);

  const [user, setUser] = useState<UserProfile>({
    name: "Michael Chen",
    email: "michael.c@tn.gov.in",
    mobile: "+91 9876543210",
    avatarUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBVpPwVPV6fl-R7ZdKSNTlJrhmXqkdhl7-na-GrzyzOY5_1FN_tX206sEf3_6FWgzOu-gg9mqSALJ0zQrqeGnQFpawDbXcuM3c4m3Bo3YM8QILc4eYUFpcIHlbLna1jVTj8zFdVYy7FbuMrdVL27x1MYDbX-loE1y_VYsCiQz2tq5HchLY2ZNt05TdfiVRXy9kiNoEXb6y2Og5vakUcCXIgvOgzj1Q93cvZP4S_WVT6aC_i6ZbheRy6",
    role: "citizen",
    isLoggedIn: true,
    district: "Chennai Corporation",
    address: "Anna Nagar, Ward 102",
    pincode: "600040",
    bio: "Civic advocate active in Tamil Nadu urban infrastructure & public hygiene monitoring.",
  });

  // Fetch civic issues from backend API with periodic live polling
  const fetchIssues = () => {
    fetch("/api/issues")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.issues)) {
          setIssues(data.issues);
        }
      })
      .catch((err) => console.warn("Failed to load backend issues:", err));
  };

  useEffect(() => {
    fetchIssues();
    const pollInterval = setInterval(fetchIssues, 4000);
    return () => clearInterval(pollInterval);
  }, []);

  // Listen for Google Maps Platform Demo Key quota exhaustion events
  useEffect(() => {
    const handleQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener("gmp-quota-exceeded", handleQuotaExceeded);
    return () => window.removeEventListener("gmp-quota-exceeded", handleQuotaExceeded);
  }, []);

  // Automatic Background Sync for Offline Reports when internet is available
  useEffect(() => {
    const handleAutoSync = async () => {
      if (!navigator.onLine) return;
      try {
        const result = await syncAllQueuedReports();
        if (result.successful.length > 0) {
          fetchIssues();
          setNotifications((prev) => [
            {
              id: `offline-synced-${Date.now()}`,
              title: "🚀 OFFLINE QUEUE AUTO-SYNCED",
              message: `Successfully synchronized ${result.successful.length} complaint(s) from local queue to Tamil Nadu Government Central Server.`,
              timestamp: Date.now(),
              read: false,
              type: "info",
              ticketId: result.successful[0]?.ticketId || result.successful[0]?.id,
            },
            ...prev,
          ]);
        }
      } catch (err) {
        console.warn("Auto sync failed:", err);
      }
    };

    window.addEventListener("online", handleAutoSync);
    // Trigger on startup if online
    if (navigator.onLine) {
      handleAutoSync();
    }
    return () => window.removeEventListener("online", handleAutoSync);
  }, []);

  // Real-time SLA notification trigger: checks if issue status is not 'Resolved'/'Closed'
  // and SLA deadline is within 2 hours, generating a high-priority push notification for assigned officer.
  useEffect(() => {
    if (!issues || issues.length === 0) return;

    const now = Date.now();
    const twoHoursMs = 2 * 60 * 60 * 1000;

    setNotifications((prevNotifs) => {
      const addedNotifs: NotificationItem[] = [];

      issues.forEach((issue) => {
        if (issue.status === "Resolved" || issue.status === "Closed") return;
        if (!issue.slaDeadline) return;

        const timeRemaining = issue.slaDeadline - now;
        // Check if SLA deadline is within 2 hours (including overdue/breached)
        if (timeRemaining <= twoHoursMs) {
          const ticketRef = issue.ticketId || issue.id;
          const notifId = `sla-warning-${ticketRef}`;

          // Check if notification already exists for this ticket
          const exists = prevNotifs.some(
            (n) => n.id === notifId || (n.type === "sla_warning" && n.ticketId === ticketRef)
          );

          if (!exists) {
            const officerName = issue.assignedOfficer || `${issue.department} Officer`;
            const hoursLeft = Math.max(0, Math.floor(timeRemaining / (1000 * 60 * 60)));
            const minsLeft = Math.max(0, Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60)));
            const timeText = timeRemaining <= 0 ? "OVERDUE / BREACHED" : `${hoursLeft}h ${minsLeft}m remaining`;

            addedNotifs.push({
              id: notifId,
              title: "🚨 HIGH-PRIORITY SLA WARNING",
              message: `Officer Push Alert for ${officerName}: Ticket #${ticketRef} (${issue.title}) SLA deadline is within 2 hours! [${timeText}]`,
              timestamp: now,
              read: false,
              type: "sla_warning",
              ticketId: ticketRef,
            });
          }
        }
      });

      if (addedNotifs.length === 0) return prevNotifs;
      return [...addedNotifs, ...prevNotifs];
    });
  }, [issues]);

  // Handle AI analysis completed
  const handleAnalysisComplete = (
    analysis: AIAnalysisResult,
    formData: {
      title: string;
      category: string;
      description: string;
      imageBase64?: string;
      locationName: string;
      lat: number;
      lng: number;
      citizenPhone?: string;
      enableWhatsAppFollowUp?: boolean;
    }
  ) => {
    setLastAnalysis(analysis);
    setLastFormData(formData);
    setCurrentTab("analysis");
  };

  // Submit confirmed complaint to backend (or offline queue if disconnected)
  const handleSubmitComplaint = async () => {
    if (!lastAnalysis || !lastFormData) return;

    // If offline, save directly to offline localStorage queue
    if (!navigator.onLine) {
      const queuedReport = saveReportToQueue(lastFormData, lastAnalysis, user.name);
      setNotifications((prev) => [
        {
          id: `offline-saved-${Date.now()}`,
          title: "📦 SAVED TO OFFLINE QUEUE",
          message: `Complaint #${queuedReport.offlineTicketId} saved locally. It will auto-sync to Government Central System as soon as internet connection is restored.`,
          timestamp: Date.now(),
          read: false,
          type: "info",
          ticketId: queuedReport.offlineTicketId,
        },
        ...prev,
      ]);
      setCurrentTab("dashboard");
      return;
    }

    const newIssuePayload = {
      title: lastFormData.title,
      category:
        lastFormData.category === "light"
          ? "Street Light"
          : lastFormData.category === "water"
          ? "Water Leakage"
          : lastFormData.category === "garbage"
          ? "Garbage / Waste"
          : "Road Damage",
      description: lastFormData.description,
      priority: lastAnalysis.priorityLevel,
      priorityScore: lastAnalysis.priorityScore,
      department: lastAnalysis.recommendedDept,
      locationName: lastFormData.locationName,
      lat: lastFormData.lat,
      lng: lastFormData.lng,
      imageUrl: lastFormData.imageBase64,
      reporter: user.name,
      citizenPhone: lastFormData.citizenPhone || user.mobile,
      breakdown: {
        severity: lastAnalysis.severity,
        publicImpact: lastAnalysis.publicImpact,
        safetyRisk: lastAnalysis.safetyRisk,
      },
      recommendation: lastAnalysis.recommendation,
      aiConfidence: lastAnalysis.confidence,
    };

    try {
      const res = await fetch("/api/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newIssuePayload),
      });

      const data = await res.json();
      if (data.success && data.issue) {
        setIssues((prev) => [data.issue, ...prev]);

        // Proactively activate 24/7 WhatsApp AI Grievance Assistant
        const assignedPhone = lastFormData.citizenPhone || user.mobile || "+91 98765 43210";
        if (lastFormData.enableWhatsAppFollowUp !== false) {
          setWhatsAppTicketData({
            ticketId: data.issue.ticketId || data.issue.id,
            issue: data.issue,
            phone: assignedPhone,
          });
          setIsWhatsAppModalOpen(true);
        }

        setNotifications((prev) => [
          {
            id: `wa-initiated-${Date.now()}`,
            title: "💬 24/7 WHATSAPP AI ASSISTANT ACTIVATED",
            message: `Automated WhatsApp follow-up initiated for Ticket #${data.issue.ticketId}. Our 24/7 AI bot is interviewing you to assess community impact & speed up SLA resolution.`,
            timestamp: Date.now(),
            read: false,
            type: "info",
            ticketId: data.issue.ticketId,
          },
          ...prev,
        ]);
      } else {
        throw new Error("Server error");
      }
    } catch (err) {
      console.warn("Network error posting issue - saving to offline queue:", err);
      const queued = saveReportToQueue(lastFormData, lastAnalysis, user.name);
      setNotifications((prev) => [
        {
          id: `offline-saved-${Date.now()}`,
          title: "📦 SAVED TO OFFLINE QUEUE",
          message: `Connection dropped. Complaint #${queued.offlineTicketId} saved to offline queue and will sync automatically.`,
          timestamp: Date.now(),
          read: false,
          type: "info",
          ticketId: queued.offlineTicketId,
        },
        ...prev,
      ]);
    }

    setCurrentTab("dashboard");
  };

  // Toggle User Role
  const handleToggleUserRole = () => {
    setUser((prev) => {
      const nextRole = prev.role === "citizen" ? "admin" : "citizen";
      return {
        ...prev,
        role: nextRole,
        name: nextRole === "admin" ? "Sarah Jenkins (Officer)" : "Michael Chen",
      };
    });
  };

  // Update status with Department Authority enforcement
  const handleUpdateIssueStatus = (id: string, newStatus: any) => {
    fetch(`/api/issues/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: newStatus,
        role: user.role,
        department: user.department,
        updatedBy: `${user.name} (${user.role === "admin" ? "State Admin" : user.department || "Officer"})`,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (!data.success && data.error) {
          setNotifications((prev) => [
            {
              id: `auth-err-${Date.now()}`,
              title: "🔒 JURISDICTION RESTRICTION",
              message: data.error,
              timestamp: Date.now(),
              read: false,
              type: "sla_warning",
            },
            ...prev,
          ]);
        }
        fetchIssues();
      })
      .catch((err) => console.warn("Update status error:", err));
  };

  // Citizen Re-verification Handler
  const handleCitizenVerify = async (
    issueId: string,
    verified: boolean,
    feedback?: string,
    reopenReason?: string,
    proofImageUrl?: string,
    satisfactionScore?: number
  ) => {
    try {
      const res = await fetch(`/api/issues/${issueId}/citizen-verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verified,
          feedback,
          reopenReason,
          proofImageUrl,
          satisfactionScore,
          citizenName: user.name,
        }),
      });
      const data = await res.json();
      if (data.success) {
        fetchIssues();
        setSelectedModalIssue(null);
        if (!verified) {
          setNotifications((prev) => [
            {
              id: `reopen-reassigned-${Date.now()}`,
              title: "🚨 COMPLAINT REOPENED & RE-ASSIGNED",
              message: `Ticket #${data.issue?.ticketId || issueId} marked as Not Resolved. Evidence recorded and re-assigned to ${data.issue?.assignedOfficer || 'Senior Authority'} with priority SLA.`,
              timestamp: Date.now(),
              read: false,
              type: "reopened",
              ticketId: data.issue?.ticketId || issueId,
            },
            ...prev,
          ]);
        } else {
          setNotifications((prev) => [
            {
              id: `verify-resolved-${Date.now()}`,
              title: "✓ RESOLUTION CONFIRMED",
              message: `Ticket #${data.issue?.ticketId || issueId} verified on-site by citizen. Ready for official closure.`,
              timestamp: Date.now(),
              read: false,
              type: "resolved",
              ticketId: data.issue?.ticketId || issueId,
            },
            ...prev,
          ]);
        }
      }
    } catch (err) {
      console.error("Citizen verification failed:", err);
    }
  };

  // Officer Proof Upload Handler with Department Authority enforcement
  const handleOfficerProofUpload = async (
    issueId: string,
    proofData: {
      beforeImageUrl: string;
      afterImageUrl: string;
      remarks: string;
      officerName: string;
    }
  ) => {
    try {
      const res = await fetch(`/api/issues/${issueId}/action-proof`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...proofData,
          role: user.role,
          department: user.department,
        }),
      });
      const data = await res.json();
      if (data.success) {
        fetchIssues();
        setSelectedProofIssue(null);
      } else {
        setNotifications((prev) => [
          {
            id: `auth-proof-err-${Date.now()}`,
            title: "🔒 JURISDICTION RESTRICTION",
            message: data.error || "You are not authorized to upload proof for this department.",
            timestamp: Date.now(),
            read: false,
            type: "sla_warning",
          },
          ...prev,
        ]);
      }
    } catch (err) {
      console.error("Proof upload failed:", err);
    }
  };

  const handleMarkNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const handleSelectNotificationTicket = (ticketId: string) => {
    const found = issues.find((i) => i.id === ticketId || i.ticketId === ticketId);
    if (found) {
      setSelectedModalIssue(found);
    }
  };

  // Archive issue handler with optimistic state and API sync
  const handleArchiveIssue = async (issue: CivicIssue) => {
    const updated = { ...issue, isArchived: true, archivedAt: Date.now() };
    setIssues((prev) => prev.map((i) => (i.id === issue.id ? updated : i)));
    try {
      await fetch(`/api/issues/${issue.id}/archive`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isArchived: true }),
      });
    } catch (err) {
      console.warn("Failed to archive issue on server:", err);
    }
  };

  // Delete issue handler with optimistic state and API sync
  const handleDeleteIssue = async (issue: CivicIssue) => {
    const updated = { ...issue, isDeleted: true, deletedAt: Date.now() };
    setIssues((prev) => prev.map((i) => (i.id === issue.id ? updated : i)));
    try {
      await fetch(`/api/issues/${issue.id}`, {
        method: "DELETE",
      });
    } catch (err) {
      console.warn("Failed to delete issue on server:", err);
    }
  };

  // Restore issue handler (undo archive or delete)
  const handleRestoreIssue = async (issue: CivicIssue) => {
    const updated = {
      ...issue,
      isDeleted: false,
      deletedAt: undefined,
      isArchived: false,
      archivedAt: undefined,
    };
    setIssues((prev) => prev.map((i) => (i.id === issue.id ? updated : i)));
    try {
      await fetch(`/api/issues/${issue.id}/restore`, {
        method: "PATCH",
      });
    } catch (err) {
      console.warn("Failed to restore issue on server:", err);
    }
  };

  return (
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY} region="IN" language="en">
      <div className="min-h-screen flex flex-col bg-[#080c14] text-white font-sans antialiased relative overflow-x-hidden selection:bg-orange-500 selection:text-black">
        {mapsQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{" "}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{" "}
              for instructions to update your account.
            </span>
          </div>
        )}
        {/* Background Ambient Depth Orbs - Modern Civic Tech Theme */}
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          <div className="absolute top-[-15%] left-[-10%] w-[65vw] h-[65vw] max-w-[700px] max-h-[700px] rounded-full bg-gradient-to-br from-orange-600/12 to-amber-600/5 blur-[140px]"></div>
          <div className="absolute bottom-[-15%] right-[-10%] w-[55vw] h-[55vw] max-w-[650px] max-h-[650px] rounded-full bg-gradient-to-tl from-blue-600/10 via-emerald-600/5 to-transparent blur-[140px]"></div>
          <div className="absolute top-[40%] right-[10%] w-[35vw] h-[35vw] max-w-[400px] max-h-[400px] rounded-full bg-orange-500/5 blur-[120px]"></div>
        </div>

      {/* Top Shared Header */}
      <Header
        currentTab={currentTab}
        onNavigate={setCurrentTab}
        user={user}
        onToggleUserRole={handleToggleUserRole}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onSelectTicket={handleSelectNotificationTicket}
        issues={issues}
        onOpenWhatsApp={() => {
          setWhatsAppTicketData(null);
          setIsWhatsAppModalOpen(true);
        }}
      />

      {/* Main Tab Render */}
      <div className="flex-1 flex flex-col">
        {currentTab === "home" && <HomeScreen onNavigate={setCurrentTab} />}

        {currentTab === "report" && (
          <ReportScreen
            onAnalysisComplete={handleAnalysisComplete}
            existingIssues={issues}
            onSelectExistingIssue={(issue) => setSelectedModalIssue(issue)}
            onRefreshIssues={fetchIssues}
            initialLocation={preselectedReportLocation}
            onIssueSynced={(syncedIssue) => {
              setIssues((prev) => [syncedIssue, ...prev.filter((i) => i.id !== syncedIssue.id)]);
            }}
          />
        )}

        {currentTab === "analysis" && lastAnalysis && lastFormData && (
          <AnalysisScreen
            analysis={lastAnalysis}
            formData={lastFormData}
            onSubmitComplaint={handleSubmitComplaint}
            onEditReport={() => setCurrentTab("report")}
          />
        )}

        {currentTab === "dashboard" && (
          <DashboardScreen
            issues={issues}
            user={user}
            onSelectIssue={(issue) => setSelectedModalIssue(issue)}
            onNavigate={setCurrentTab}
            onArchiveIssue={handleArchiveIssue}
            onDeleteIssue={handleDeleteIssue}
            onRestoreIssue={handleRestoreIssue}
            onOpenWhatsAppAi={(issue) => {
              setWhatsAppTicketData({
                ticketId: issue.ticketId || issue.id,
                issue,
                phone: issue.citizenPhone || user.mobile,
              });
              setIsWhatsAppModalOpen(true);
            }}
          />
        )}

        {currentTab === "transparency" && <PublicTransparencyDashboard />}

        {currentTab === "map" && (
          <LiveMapScreen
            issues={issues}
            onSelectIssue={(issue) => setSelectedModalIssue(issue)}
            onNavigate={setCurrentTab}
            onPinLocationForReport={(loc) => setPreselectedReportLocation(loc)}
          />
        )}

        {currentTab === "login" && (
          <LoginScreen
            user={user}
            issues={issues}
            onLoginSuccess={(loggedInUser) => {
              setUser(loggedInUser);
              if (loggedInUser.role === "official" || loggedInUser.role === "admin") {
                setCurrentTab("admin");
              } else {
                setCurrentTab("dashboard");
              }
            }}
            onUpdateUser={(updatedUser) => setUser(updatedUser)}
          />
        )}

        {currentTab === "admin" && (
          <AdminScreen
            issues={issues}
            onUpdateIssueStatus={handleUpdateIssueStatus}
            onRefreshIssues={fetchIssues}
            user={user}
            onUpdateUser={setUser}
          />
        )}
      </div>

      {/* Shared Accountability & Complaint Tracking Modal */}
      {selectedModalIssue && (
        <ComplaintTrackingModal
          issue={selectedModalIssue}
          onClose={() => setSelectedModalIssue(null)}
          onCitizenVerify={handleCitizenVerify}
          onOfficerUploadProof={(issue) => {
            setSelectedModalIssue(null);
            setSelectedProofIssue(issue);
          }}
          onOpenWhatsAppAi={(issue) => {
            setWhatsAppTicketData({
              ticketId: issue.ticketId || issue.id,
              issue,
              phone: issue.citizenPhone || user.mobile,
            });
            setIsWhatsAppModalOpen(true);
          }}
          isOfficerRole={user.role === "official" || user.role === "admin"}
          user={user}
          onRefreshIssues={fetchIssues}
        />
      )}

      {/* Action Proof Modal for Officers */}
      {selectedProofIssue && (
        <ActionProofModal
          issue={selectedProofIssue}
          onClose={() => setSelectedProofIssue(null)}
          onSubmitProof={(issueId, proofData) => handleOfficerProofUpload(issueId, proofData)}
        />
      )}

      {/* 24/7 WhatsApp AI Grievance Assistant Modal */}
      <WhatsAppAiAssistantModal
        isOpen={isWhatsAppModalOpen}
        onClose={() => setIsWhatsAppModalOpen(false)}
        ticketId={whatsAppTicketData?.ticketId}
        issue={whatsAppTicketData?.issue}
        citizenPhone={whatsAppTicketData?.phone || user.mobile}
        onNavigateToDashboard={() => {
          setIsWhatsAppModalOpen(false);
          setCurrentTab("admin");
        }}
        onIssueCreated={(newIssue) => {
          setIssues((prev) => [newIssue, ...prev]);
          setNotifications((prev) => [
            {
              id: `wa-new-ticket-${Date.now()}`,
              title: "📱 புதிய புகார் பதிவு செய்யப்பட்டது (WhatsApp AI)",
              message: `Ticket #${newIssue.ticketId} (${newIssue.title}) வாட்ஸ்அப் மூலம் வெற்றிகரமாக பதிவு செய்யப்பட்டு ${newIssue.department} துறைக்கு அனுப்பப்பட்டுள்ளது.`,
              timestamp: Date.now(),
              read: false,
              type: "info",
              ticketId: newIssue.ticketId,
            },
            ...prev,
          ]);
        }}
        onIssueUpdated={(updatedIssue) => {
          setIssues((prev) =>
            prev.map((i) => (i.id === updatedIssue.id ? updatedIssue : i))
          );
          if (selectedModalIssue && selectedModalIssue.id === updatedIssue.id) {
            setSelectedModalIssue(updatedIssue);
          }
        }}
      />

      {/* Floating 24/7 WhatsApp AI Quick-Action Button */}
      <button
        onClick={() => {
          setWhatsAppTicketData(null);
          setIsWhatsAppModalOpen(true);
        }}
        className="fixed bottom-20 md:bottom-8 right-3 sm:right-6 z-40 bg-[#25D366] hover:bg-[#20ba59] active:scale-95 text-black font-extrabold p-2.5 sm:px-4 sm:py-3 rounded-full shadow-[0_6px_28px_rgba(37,211,102,0.45)] flex items-center gap-2 sm:gap-2.5 transition-all group border-2 border-white/20 cursor-pointer"
        title="24/7 WhatsApp AI Grievance Bot - Report any problem or chat directly"
      >
        <div className="relative">
          <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#075E54] shadow">
            <span className="material-symbols-outlined text-xl">chat</span>
          </div>
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 border-2 border-white rounded-full animate-ping"></span>
        </div>
        <div className="hidden sm:flex flex-col text-left pr-1">
          <span className="text-[12px] font-black text-black leading-tight tracking-tight">
            24/7 வாட்ஸ்அப் AI
          </span>
          <span className="text-[10px] font-semibold text-black/75 leading-tight">
            Tamil Grievance Bot
          </span>
        </div>
      </button>

      {/* Floating Presentation & Demo Control Bar */}
      <DemoSimulationPanel
        issues={issues}
        onRefreshIssues={fetchIssues}
        onToggleUserRole={handleToggleUserRole}
        userRole={user.role}
      />

      {/* Persistent Bottom Nav for Mobile */}
      <BottomNav
        currentTab={currentTab}
        onNavigate={setCurrentTab}
        activeIssueCount={issues.filter((i) => i.status !== "Resolved" && i.status !== "Closed").length}
      />
      </div>
    </APIProvider>
  );
}
