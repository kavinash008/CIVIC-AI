import { AIAnalysisResult, CivicIssue, PriorityLevel } from "../types";

export interface QueuedReport {
  id: string;
  offlineTicketId: string;
  createdAt: number;
  reporter: string;
  formData: {
    title: string;
    category: string;
    description: string;
    imageBase64?: string;
    locationName: string;
    lat: number;
    lng: number;
  };
  analysis: AIAnalysisResult;
  syncStatus: "pending" | "syncing" | "synced" | "failed";
  retryCount: number;
  lastError?: string;
  lastAttempt?: number;
  syncedTicketId?: string;
}

const QUEUE_STORAGE_KEY = "civic_action_offline_reports_queue_v1";

// Helper to get stored reports safely
export function getQueuedReports(): QueuedReport[] {
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Failed to read offline queue from localStorage:", err);
    return [];
  }
}

// Helper to write reports safely
export function setQueuedReports(reports: QueuedReport[]): void {
  try {
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(reports));
    // Dispatch a custom window event for real-time reactivity across components
    window.dispatchEvent(new CustomEvent("civic_offline_queue_updated", { detail: reports }));
  } catch (err) {
    console.error("Failed to save offline queue to localStorage:", err);
  }
}

// Generate offline fallback analysis for instant offline previews
export function generateOfflineAnalysis(
  title: string,
  category: string,
  description: string
): AIAnalysisResult {
  const text = `${title} ${description} ${category}`.toLowerCase();

  let detectedIssue = "Civic Infrastructure Defect (Offline Synthetic Analysis)";
  let recommendedDept = "Roads & Municipal Engineering";
  let priorityScore = 85;
  let priorityLevel: PriorityLevel = "HIGH";
  let severity = 80;
  let publicImpact = 78;
  let safetyRisk = 82;
  let recommendation = "Offline local queue recorded. Field team will review upon synchronization.";

  if (
    text.includes("water") ||
    text.includes("leak") ||
    text.includes("pipe") ||
    text.includes("குடிநீர்") ||
    text.includes("தண்ணீர்") ||
    category === "water"
  ) {
    detectedIssue = "Water Main Issue / Leakage (குடிநீர் கசிவு)";
    recommendedDept = "Water Supply & Sewerage Board";
    priorityScore = 94;
    priorityLevel = "CRITICAL";
    severity = 90;
    publicImpact = 92;
    safetyRisk = 96;
    recommendation = "Immediate valve inspection and emergency repair queued for priority sync.";
  } else if (
    text.includes("garbage") ||
    text.includes("waste") ||
    text.includes("trash") ||
    text.includes("குப்பை") ||
    category === "garbage"
  ) {
    detectedIssue = "Garbage Overflow / Waste (குப்பை தேக்கம்)";
    recommendedDept = "Sanitation Department";
    priorityScore = 70;
    priorityLevel = "MEDIUM";
    severity = 68;
    publicImpact = 74;
    safetyRisk = 60;
    recommendation = "Waste clearance truck will be scheduled upon upload.";
  } else if (
    text.includes("light") ||
    text.includes("lamp") ||
    text.includes("விளக்கு") ||
    category === "light"
  ) {
    detectedIssue = "Street Light Outage (தெருவிளக்கு பழுது)";
    recommendedDept = "Electrical Department";
    priorityScore = 52;
    priorityLevel = "LOW";
    severity = 50;
    publicImpact = 55;
    safetyRisk = 50;
    recommendation = "Electrical maintenance check queued for transmission.";
  } else if (
    text.includes("drain") ||
    text.includes("sewage") ||
    text.includes("கழிவுநீர்") ||
    category === "vandalism"
  ) {
    detectedIssue = "Drainage Blockage / Overflow (சாக்கடை அடைப்பு)";
    recommendedDept = "Public Health & Drainage";
    priorityScore = 88;
    priorityLevel = "HIGH";
    severity = 85;
    publicImpact = 88;
    safetyRisk = 86;
    recommendation = "Drainage de-silt crew alert prepared.";
  }

  return {
    detectedIssue,
    confidence: 90,
    recommendedDept,
    priorityScore,
    priorityLevel,
    severity,
    publicImpact,
    safetyRisk,
    recommendation,
    suggestedSlaHours: priorityScore >= 90 ? 24 : priorityScore >= 70 ? 48 : 72,
  };
}

// Add a new report to offline queue
export function saveReportToQueue(
  formData: QueuedReport["formData"],
  analysis: AIAnalysisResult,
  reporter: string = "Citizen Reporter"
): QueuedReport {
  const timestamp = Date.now();
  const randomSuffix = Math.floor(100000 + Math.random() * 900000);
  const offlineTicketId = `OFF-${new Date().getFullYear()}-${randomSuffix}`;

  const newReport: QueuedReport = {
    id: `queue-${timestamp}-${randomSuffix}`,
    offlineTicketId,
    createdAt: timestamp,
    reporter,
    formData,
    analysis,
    syncStatus: "pending",
    retryCount: 0,
  };

  const currentQueue = getQueuedReports();
  const updatedQueue = [newReport, ...currentQueue];
  setQueuedReports(updatedQueue);

  return newReport;
}

// Update specific queued report
export function updateQueuedReport(id: string, updates: Partial<QueuedReport>): void {
  const currentQueue = getQueuedReports();
  const updated = currentQueue.map((item) => (item.id === id ? { ...item, ...updates } : item));
  setQueuedReports(updated);
}

// Remove queued report by ID
export function removeQueuedReport(id: string): void {
  const currentQueue = getQueuedReports();
  const filtered = currentQueue.filter((item) => item.id !== id);
  setQueuedReports(filtered);
}

// Clear all synced reports from queue
export function clearSyncedReports(): void {
  const currentQueue = getQueuedReports();
  const filtered = currentQueue.filter((item) => item.syncStatus !== "synced");
  setQueuedReports(filtered);
}

// Clear entire queue
export function clearAllQueuedReports(): void {
  setQueuedReports([]);
}

// Sync a single queued report to server API
export async function syncSingleReport(report: QueuedReport): Promise<CivicIssue> {
  const newIssuePayload = {
    title: report.formData.title,
    category:
      report.formData.category === "light"
        ? "Street Light"
        : report.formData.category === "water"
        ? "Water Leakage"
        : report.formData.category === "garbage"
        ? "Garbage / Waste"
        : report.formData.category === "vandalism"
        ? "Drainage & Sewerage"
        : "Road Damage",
    description: `${report.formData.description} [Offline Recorded on ${new Date(report.createdAt).toLocaleString("en-IN")}]`,
    priority: report.analysis.priorityLevel,
    priorityScore: report.analysis.priorityScore,
    department: report.analysis.recommendedDept,
    locationName: report.formData.locationName,
    lat: report.formData.lat,
    lng: report.formData.lng,
    imageUrl: report.formData.imageBase64,
    reporter: report.reporter || "Citizen Reporter",
    breakdown: {
      severity: report.analysis.severity,
      publicImpact: report.analysis.publicImpact,
      safetyRisk: report.analysis.safetyRisk,
    },
    recommendation: report.analysis.recommendation,
    aiConfidence: report.analysis.confidence,
    offlineQueueOrigin: report.offlineTicketId,
  };

  const response = await fetch("/api/issues", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(newIssuePayload),
  });

  if (!response.ok) {
    throw new Error(`Server returned HTTP ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();
  if (!data.success || !data.issue) {
    throw new Error(data.error || "Failed to create issue from offline queue");
  }

  return data.issue as CivicIssue;
}

// Sync all pending reports in the offline queue
export async function syncAllQueuedReports(
  onProgress?: (synced: number, total: number, lastIssue?: CivicIssue) => void
): Promise<{ successful: CivicIssue[]; failed: QueuedReport[] }> {
  const queue = getQueuedReports();
  const pendingItems = queue.filter(
    (item) => item.syncStatus === "pending" || item.syncStatus === "failed"
  );

  if (pendingItems.length === 0) {
    return { successful: [], failed: [] };
  }

  const successful: CivicIssue[] = [];
  const failed: QueuedReport[] = [];

  let count = 0;
  const total = pendingItems.length;

  for (const report of pendingItems) {
    updateQueuedReport(report.id, {
      syncStatus: "syncing",
      lastAttempt: Date.now(),
      retryCount: (report.retryCount || 0) + 1,
    });

    try {
      const createdIssue = await syncSingleReport(report);
      successful.push(createdIssue);
      count++;

      // Update as synced and store returned server ticket ID
      updateQueuedReport(report.id, {
        syncStatus: "synced",
        syncedTicketId: createdIssue.ticketId,
        lastError: undefined,
      });

      if (onProgress) {
        onProgress(count, total, createdIssue);
      }
    } catch (err: any) {
      console.warn(`Sync failed for report ${report.offlineTicketId}:`, err);
      const errorMessage = err?.message || "Network request failed during sync";
      failed.push(report);

      updateQueuedReport(report.id, {
        syncStatus: "failed",
        lastError: errorMessage,
      });
    }
  }

  return { successful, failed };
}

// Network status observer
export function subscribeToNetworkStatus(onChange: (isOnline: boolean) => void): () => void {
  const handleOnline = () => onChange(true);
  const handleOffline = () => onChange(false);

  window.addEventListener("online", handleOnline);
  window.addEventListener("offline", handleOffline);

  return () => {
    window.removeEventListener("online", handleOnline);
    window.removeEventListener("offline", handleOffline);
  };
}
