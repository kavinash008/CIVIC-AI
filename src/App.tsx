import React, { Suspense, lazy, useEffect, useState } from "react";
import { APIProvider } from "@vis.gl/react-google-maps";
import { Header } from "./components/Header";
import { BottomNav } from "./components/BottomNav";
import { HomeScreen } from "./components/HomeScreen";
import { ReportScreen } from "./components/ReportScreen";
import { AnalysisScreen } from "./components/AnalysisScreen";
import { DashboardScreen } from "./components/DashboardScreen";
import { LoginScreen } from "./components/LoginScreen";
import { ComplaintTrackingModal } from "./components/ComplaintTrackingModal";
import { ActionProofModal } from "./components/ActionProofModal";

const LiveMapScreen = lazy(() =>
  import("./components/LiveMapScreen").then((m) => ({ default: m.LiveMapScreen }))
);
const AdminScreen = lazy(() =>
  import("./components/AdminScreen").then((m) => ({ default: m.AdminScreen }))
);
const PublicTransparencyDashboard = lazy(() =>
  import("./components/PublicTransparencyDashboard").then((m) => ({
    default: m.PublicTransparencyDashboard,
  }))
);
const WhatsAppAiAssistantModal = lazy(() =>
  import("./components/WhatsAppAiAssistantModal").then((m) => ({
    default: m.WhatsAppAiAssistantModal,
  }))
);
import { AIAnalysisResult, CivicIssue, NavigationTab, UserProfile, NotificationItem } from "./types";
import { ConnectionStatusBanner } from "./components/ConnectionStatusBanner";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { isAuthorizedCommandCenterUser } from "./utils/adminAuthGuard";
import {
  civicOfflineService,
  LOCAL_SAVE_CONFIRMATION_MESSAGE,
  mapComplaintRecordToCivicIssue,
} from "./services/civicOfflineService";
import {
  isBackendServerConfigured,
  networkService,
  NetworkSnapshot,
} from "./services/networkService";
import { initializeNativePlatform } from "./services/nativePlatformService";

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";

export default function App() {
  const [currentTab, setCurrentTab] = useState<NavigationTab>("home");

  const handleNavigate = (tab: NavigationTab) => {
    if (tab === "admin" && !isAuthorizedCommandCenterUser(user)) {
      setCurrentTab("login");
      return;
    }
    setCurrentTab(tab);
  };
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [preselectedReportLocation, setPreselectedReportLocation] = useState<{
    lat: number;
    lng: number;
    locationName: string;
  } | null>(null);
  const [issues, setIssues] = useState<CivicIssue[]>([]);
  const [networkState, setNetworkState] = useState<NetworkSnapshot>(networkService.getSnapshot());
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [isPersistentStorage, setIsPersistentStorage] = useState<boolean>(true);
  const [localSaveError, setLocalSaveError] = useState<boolean>(false);
  const [selectedModalIssue, setSelectedModalIssue] = useState<CivicIssue | null>(null);
  const [selectedProofIssue, setSelectedProofIssue] = useState<CivicIssue | null>(null);
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [whatsAppTicketData, setWhatsAppTicketData] = useState<{
    ticketId: string;
    issue?: CivicIssue | null;
    phone: string;
  } | null>(null);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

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
    name: "Citizen User",
    email: "",
    mobile: "",
    avatarUrl: "",
    role: "citizen",
    isLoggedIn: false,
    district: "",
    address: "",
    pincode: "",
    bio: "",
  });

  const refreshLocalIssues = async () => {
    try {
      const localRecords = await civicOfflineService.listLocalComplaints();
      const mappedLocal = localRecords.map(mapComplaintRecordToCivicIssue);
      const count = await civicOfflineService.countPendingSync();
      setPendingSyncCount(count);
      setIssues(mappedLocal);
      setLocalSaveError(false);
    } catch (err) {
      console.error("Failed to load local SQLite complaints:", err);
      setLocalSaveError(true);
    }
  };

  // Fetch civic issues from backend API ONLY when a verified backend server is configured
  const fetchIssues = () => {
    if (!isBackendServerConfigured()) {
      void refreshLocalIssues();
      return;
    }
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
    let unsubDb: (() => void) | undefined;
    let unsubNet: (() => void) | undefined;

    (async () => {
      try {
        const initInfo = await civicOfflineService.initialize();
        setIsPersistentStorage(initInfo.isPersistent);
        await refreshLocalIssues();
        unsubDb = civicOfflineService.subscribe(() => {
          void refreshLocalIssues();
        });
      } catch (err) {
        console.error("Database initialization failed:", err);
        setLocalSaveError(true);
      }

      await networkService.initialize();
      unsubNet = networkService.subscribe((snapshot) => {
        setNetworkState(snapshot);
      });
    })();

    if (isBackendServerConfigured()) {
      fetchIssues();
      const pollInterval = setInterval(fetchIssues, 4000);
      return () => {
        clearInterval(pollInterval);
        unsubDb?.();
        unsubNet?.();
      };
    }

    return () => {
      unsubDb?.();
      unsubNet?.();
    };
  }, []);

  // Listen for Android hardware back button & foreground lifecycle
  useEffect(() => {
    let cleanupNative: (() => void) | undefined;
    void initializeNativePlatform({
      onBackButton: () => {
        if (isWhatsAppModalOpen) {
          setIsWhatsAppModalOpen(false);
          return true;
        }
        if (selectedProofIssue) {
          setSelectedProofIssue(null);
          return true;
        }
        if (selectedModalIssue) {
          setSelectedModalIssue(null);
          return true;
        }
        if (currentTab !== "home") {
          setCurrentTab("home");
          return true;
        }
        return false;
      },
      onForeground: () => {
        void refreshLocalIssues();
      },
    }).then((fn) => {
      cleanupNative = fn;
    });
    return () => {
      cleanupNative?.();
    };
  }, [currentTab, isWhatsAppModalOpen, selectedModalIssue, selectedProofIssue]);

  // Listen for Google Maps Platform Demo Key quota exhaustion events
  useEffect(() => {
    const handleQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener("gmp-quota-exceeded", handleQuotaExceeded);
    return () => window.removeEventListener("gmp-quota-exceeded", handleQuotaExceeded);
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

  // Submit confirmed complaint to local SQLite (and backend only when configured)
  const handleSubmitComplaint = async () => {
    if (!lastAnalysis || !lastFormData) return;

    try {
      const categoryLabel =
        lastFormData.category === "light"
          ? "Street Light"
          : lastFormData.category === "water"
          ? "Water Leakage"
          : lastFormData.category === "garbage"
          ? "Garbage / Waste"
          : "Road Damage";

      const priorityMapped =
        lastAnalysis.priorityLevel === "CRITICAL" ||
        lastAnalysis.priorityLevel === "HIGH" ||
        lastAnalysis.priorityLevel === "MEDIUM" ||
        lastAnalysis.priorityLevel === "LOW"
          ? lastAnalysis.priorityLevel
          : "MEDIUM";

      const saved = await civicOfflineService.submitComplaintLocally({
        title: lastFormData.title,
        description: lastFormData.description,
        category: categoryLabel,
        priority: priorityMapped,
        latitude: lastFormData.lat,
        longitude: lastFormData.lng,
        address: lastFormData.locationName,
        imageDataUrlOrBase64: lastFormData.imageBase64,
      });

      setNotifications((prev) => [
        {
          id: `local-saved-${Date.now()}`,
          title: "LOCAL DEVICE SAVE",
          message: `${LOCAL_SAVE_CONFIRMATION_MESSAGE} Local Ref: ${saved.complaint.reference_id}`,
          timestamp: Date.now(),
          read: false,
          type: "info",
          ticketId: saved.complaint.reference_id,
        },
        ...prev,
      ]);
      setLocalSaveError(false);
      setCurrentTab("dashboard");
    } catch (err) {
      console.error("Failed to save complaint locally:", err);
      setLocalSaveError(true);
      setNotifications((prev) => [
        {
          id: `local-error-${Date.now()}`,
          title: "LOCAL SAVE FAILED",
          message: err instanceof Error ? err.message : "Could not persist complaint to local storage.",
          timestamp: Date.now(),
          read: false,
          type: "info",
        },
        ...prev,
      ]);
    }
  };

  // Navigate to login instead of fake role toggle
  const handleToggleUserRole = () => {
    setCurrentTab("login");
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
        {/* Background Ambient Depth Orbs (hidden on mobile for smoother WebView scrolling) */}
        <div className="hidden sm:block fixed inset-0 pointer-events-none z-0 overflow-hidden">
          <div className="absolute top-[-15%] left-[-10%] w-[65vw] h-[65vw] max-w-[700px] max-h-[700px] rounded-full bg-gradient-to-br from-orange-600/12 to-amber-600/5 blur-[140px]"></div>
          <div className="absolute bottom-[-15%] right-[-10%] w-[55vw] h-[55vw] max-w-[650px] max-h-[650px] rounded-full bg-gradient-to-tl from-blue-600/10 via-emerald-600/5 to-transparent blur-[140px]"></div>
          <div className="absolute top-[40%] right-[10%] w-[35vw] h-[35vw] max-w-[400px] max-h-[400px] rounded-full bg-orange-500/5 blur-[120px]"></div>
        </div>

      {/* Top Shared Header */}
      <Header
        currentTab={currentTab}
        onNavigate={handleNavigate}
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

      <ConnectionStatusBanner
        network={networkState}
        pendingCount={pendingSyncCount}
        hasLocalError={localSaveError}
        isPersistentStorage={isPersistentStorage}
      />

      {/* Main Tab Render */}
      <div className="flex-1 flex flex-col">
        <ErrorBoundary
          key={currentTab}
          fallbackTitle="Screen Failed to Load"
          fallbackMessage="This view could not be loaded. Your locally saved complaints remain safe. Tap Retry to reload."
        >
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center p-8 text-xs text-white/60">
              Loading screen...
            </div>
          }
        >
        {currentTab === "home" && <HomeScreen onNavigate={handleNavigate} issues={issues} />}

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
            onNavigate={handleNavigate}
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
            onNavigate={handleNavigate}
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
          isAuthorizedCommandCenterUser(user) ? (
            <AdminScreen
              issues={issues}
              onUpdateIssueStatus={handleUpdateIssueStatus}
              onRefreshIssues={fetchIssues}
              user={user}
              onUpdateUser={setUser}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="max-w-md w-full rounded-2xl border border-amber-500/30 bg-slate-900/90 p-6 text-center space-y-4">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
                  <span className="material-symbols-outlined text-2xl">lock</span>
                </div>
                <h2 className="text-base font-bold text-white">Command Center Access Restricted</h2>
                <p className="text-xs text-white/70 leading-relaxed">
                  Command Center is restricted to authenticated government officials and administrators. Server-side RBAC is enforced on all /api/v1/* endpoints.
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleNavigate("login")}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-black text-xs font-bold uppercase cursor-pointer"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate("home")}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold uppercase cursor-pointer"
                  >
                    Return Home
                  </button>
                </div>
              </div>
            </div>
          )
        )}
        </Suspense>
        </ErrorBoundary>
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

      {/* 24/7 WhatsApp AI Grievance Assistant Modal (lazy-loaded only when opened) */}
      {isWhatsAppModalOpen && (
        <ErrorBoundary
          fallbackTitle="Assistant Unavailable"
          fallbackMessage="Unable to load the assistant modal. Tap Retry or close this window."
          onReset={() => setIsWhatsAppModalOpen(false)}
        >
          <Suspense fallback={null}>
            <WhatsAppAiAssistantModal
              isOpen={isWhatsAppModalOpen}
              onClose={() => setIsWhatsAppModalOpen(false)}
              ticketId={whatsAppTicketData?.ticketId}
              issue={whatsAppTicketData?.issue}
              citizenPhone={whatsAppTicketData?.phone || user.mobile}
              onNavigateToDashboard={() => {
                setIsWhatsAppModalOpen(false);
                handleNavigate("admin");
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
          </Suspense>
        </ErrorBoundary>
      )}

      {/* Floating 24/7 WhatsApp AI Quick-Action Button */}
      <button
        onClick={() => {
          setWhatsAppTicketData(null);
          setIsWhatsAppModalOpen(true);
        }}
        aria-label="Open 24/7 WhatsApp AI Grievance Bot"
        className="hide-on-keyboard fixed bottom-20 md:bottom-8 right-3 sm:right-6 z-40 bg-[#25D366] hover:bg-[#20ba59] active:scale-95 text-black font-extrabold p-2.5 sm:px-4 sm:py-3 rounded-full shadow-[0_6px_28px_rgba(37,211,102,0.45)] flex items-center gap-2 sm:gap-2.5 transition-all group border-2 border-white/20 cursor-pointer min-h-[48px] min-w-[48px]"
        title="24/7 WhatsApp AI Grievance Bot - Report any problem or chat directly"
      >
        <div className="relative">
          <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#075E54] shadow">
            <span className="material-symbols-outlined text-xl">chat</span>
          </div>
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 border-2 border-white rounded-full"></span>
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

      {/* Persistent Bottom Nav for Mobile */}
      <BottomNav
        currentTab={currentTab}
        onNavigate={handleNavigate}
        activeIssueCount={issues.filter((i) => i.status !== "Resolved" && i.status !== "Closed").length}
        user={user}
      />
      </div>
    </APIProvider>
  );
}
