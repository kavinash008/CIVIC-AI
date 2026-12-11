import React, { useState, useEffect } from "react";
import {
  QueuedReport,
  getQueuedReports,
  removeQueuedReport,
  syncSingleReport,
  syncAllQueuedReports,
  clearSyncedReports,
} from "../utils/offlineQueue";
import { CivicIssue } from "../types";

interface OfflineQueueManagerProps {
  onIssueSynced?: (newIssue: CivicIssue) => void;
  onRefreshAllIssues?: () => void;
}

export const OfflineQueueManager: React.FC<OfflineQueueManagerProps> = ({
  onIssueSynced,
  onRefreshAllIssues,
}) => {
  const [queue, setQueue] = useState<QueuedReport[]>([]);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [isSyncingAll, setIsSyncingAll] = useState<boolean>(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [lastSyncResult, setLastSyncResult] = useState<string | null>(null);

  // Load queue from localStorage and listen to real-time custom events
  const refreshQueue = () => {
    setQueue(getQueuedReports());
  };

  useEffect(() => {
    refreshQueue();

    const handleQueueUpdated = () => refreshQueue();
    window.addEventListener("civic_offline_queue_updated", handleQueueUpdated);

    const handleOnline = () => {
      setIsOnline(true);
      // Auto-trigger sync when network reconnects
      triggerAutoSync();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("civic_offline_queue_updated", handleQueueUpdated);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const triggerAutoSync = async () => {
    const current = getQueuedReports();
    const hasPending = current.some((i) => i.syncStatus === "pending" || i.syncStatus === "failed");
    if (!hasPending) return;

    setIsSyncingAll(true);
    setLastSyncResult("இணைய இணைப்பு மீண்டும் கிடைத்தது! தானியங்கி ஒத்திசைவு நடைபெறுகிறது (Connection restored. Auto-syncing pending reports...)");

    const result = await syncAllQueuedReports((synced, total, lastIssue) => {
      refreshQueue();
      if (lastIssue && onIssueSynced) {
        onIssueSynced(lastIssue);
      }
    });

    setIsSyncingAll(false);
    refreshQueue();

    if (result.successful.length > 0) {
      setLastSyncResult(
        `✅ ${result.successful.length} புகார்கள் வெற்றிகரமாக ஒத்திசைக்கப்பட்டன (${result.successful.length} report(s) synced to government server).`
      );
      if (onRefreshAllIssues) {
        onRefreshAllIssues();
      }
    } else if (result.failed.length > 0) {
      setLastSyncResult(`⚠️ ${result.failed.length} complaint(s) could not sync. Will retry automatically.`);
    }
  };

  const handleManualSyncAll = async () => {
    if (isSyncingAll) return;
    setIsSyncingAll(true);
    setLastSyncResult("ஒத்திசைவு நடைபெறுகிறது (Synchronizing offline reports with TN Civic Server...)");

    try {
      const result = await syncAllQueuedReports((synced, total, lastIssue) => {
        refreshQueue();
        if (lastIssue && onIssueSynced) {
          onIssueSynced(lastIssue);
        }
      });

      if (result.successful.length > 0) {
        setLastSyncResult(`✅ ${result.successful.length} offline complaint(s) successfully registered.`);
        if (onRefreshAllIssues) {
          onRefreshAllIssues();
        }
      } else if (result.failed.length > 0) {
        setLastSyncResult(`⚠️ ${result.failed.length} item(s) failed to sync. Please verify server connection.`);
      } else {
        setLastSyncResult("No pending reports to sync.");
      }
    } catch (err: any) {
      setLastSyncResult(`Sync error: ${err.message || "Failed to contact server"}`);
    } finally {
      setIsSyncingAll(false);
      refreshQueue();
    }
  };

  const handleSyncSingle = async (report: QueuedReport) => {
    setSyncingId(report.id);
    try {
      const created = await syncSingleReport(report);
      refreshQueue();
      if (onIssueSynced) {
        onIssueSynced(created);
      }
      if (onRefreshAllIssues) {
        onRefreshAllIssues();
      }
      setLastSyncResult(`✅ Ticket #${created.ticketId} synchronized.`);
    } catch (err: any) {
      refreshQueue();
      setLastSyncResult(`Sync failed: ${err.message}`);
    } finally {
      setSyncingId(null);
    }
  };

  const handleDelete = (id: string) => {
    removeQueuedReport(id);
    refreshQueue();
  };

  const handleClearSynced = () => {
    clearSyncedReports();
    refreshQueue();
  };

  const pendingCount = queue.filter((i) => i.syncStatus === "pending" || i.syncStatus === "failed").length;
  const syncedCount = queue.filter((i) => i.syncStatus === "synced").length;

  if (queue.length === 0 && isOnline) {
    return null;
  }

  return (
    <div className="glass-card rounded-2xl p-4 border border-white/10 space-y-3 transition-all mb-4 text-left">
      {/* Network Status & Queue Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center ${
              !isOnline
                ? "bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse"
                : pendingCount > 0
                ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">
              {!isOnline ? "wifi_off" : pendingCount > 0 ? "cloud_sync" : "cloud_done"}
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-extrabold text-white uppercase tracking-wider">
                {!isOnline ? "Offline Mode (இணைப்பிலா நிலை)" : "Offline Storage Queue"}
              </h4>
              <span
                className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                  !isOnline
                    ? "bg-red-500/20 text-red-300 border-red-500/40"
                    : "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                }`}
              >
                {isOnline ? "Online" : "Offline Active"}
              </span>

              {pendingCount > 0 && (
                <span className="text-[9px] font-black bg-orange-500/20 text-orange-300 border border-orange-500/40 px-2 py-0.5 rounded-full animate-bounce">
                  {pendingCount} Pending Sync
                </span>
              )}
            </div>

            <p className="text-[11px] text-white/60">
              {!isOnline
                ? "இணைய இணைப்பு இல்லை. சமர்ப்பிக்கும் புகார்கள் சாதனத்தில் சேமிக்கப்பட்டு இணையம் வந்ததும் தானாகப் பதிவேற்றப்படும்."
                : "Reports filed offline are stored in local storage and synced automatically when connected."}
            </p>
          </div>
        </div>

        {/* Sync All & Expand Buttons */}
        <div className="flex items-center gap-2">
          {pendingCount > 0 && isOnline && (
            <button
              type="button"
              onClick={handleManualSyncAll}
              disabled={isSyncingAll}
              className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-black text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-[0_0_12px_rgba(249,115,22,0.4)] cursor-pointer disabled:opacity-50"
            >
              <span className={`material-symbols-outlined text-[16px] ${isSyncingAll ? "animate-spin" : ""}`}>
                sync
              </span>
              {isSyncingAll ? "Syncing..." : "Sync All Now (ஒத்திசை)"}
            </button>
          )}

          {queue.length > 0 && (
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              className="text-white/70 hover:text-white p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer text-xs flex items-center gap-1"
              title={isExpanded ? "Collapse Queue" : "View Queued Reports"}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider hidden sm:inline">
                Queue ({queue.length})
              </span>
              <span className="material-symbols-outlined text-[18px]">
                {isExpanded ? "expand_less" : "expand_more"}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Sync Status Banner */}
      {lastSyncResult && (
        <div className="text-[11px] text-orange-300/90 bg-orange-500/10 px-3 py-2 rounded-xl border border-orange-500/20 flex items-center justify-between gap-2 animate-fadeIn">
          <span className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-sm text-orange-400">info</span>
            {lastSyncResult}
          </span>
          <button
            type="button"
            onClick={() => setLastSyncResult(null)}
            className="text-white/40 hover:text-white text-xs cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Expanded Queue Drawer */}
      {isExpanded && queue.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-white/10 animate-fadeIn">
          <div className="flex items-center justify-between text-[10px] uppercase font-bold text-white/50 px-1">
            <span>Saved Offline Reports ({queue.length})</span>
            {syncedCount > 0 && (
              <button
                type="button"
                onClick={handleClearSynced}
                className="text-white/60 hover:text-orange-400 transition-colors cursor-pointer underline"
              >
                Clear {syncedCount} Synced
              </button>
            )}
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {queue.map((item) => {
              const isItemSyncing = syncingId === item.id || (isSyncingAll && item.syncStatus === "pending");

              return (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl border transition-all text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    item.syncStatus === "synced"
                      ? "bg-emerald-500/5 border-emerald-500/20"
                      : item.syncStatus === "failed"
                      ? "bg-red-500/10 border-red-500/30"
                      : "bg-white/5 border-white/10"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {item.formData.imageBase64 && (
                      <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 border border-white/10 bg-black/40">
                        <img
                          src={item.formData.imageBase64}
                          alt="Queued Issue"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-[10px] font-mono font-bold text-orange-400">
                          {item.offlineTicketId}
                        </span>
                        {item.syncedTicketId && (
                          <span className="text-[9px] font-mono font-bold text-emerald-400 bg-emerald-500/20 px-1.5 py-0.2 rounded border border-emerald-500/30">
                            → {item.syncedTicketId}
                          </span>
                        )}
                        <span
                          className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded border ${
                            item.syncStatus === "synced"
                              ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                              : item.syncStatus === "failed"
                              ? "bg-red-500/20 text-red-300 border-red-500/40"
                              : isItemSyncing
                              ? "bg-blue-500/20 text-blue-300 border-blue-500/40"
                              : "bg-amber-500/20 text-amber-300 border-amber-500/40"
                          }`}
                        >
                          {isItemSyncing ? "Syncing..." : item.syncStatus}
                        </span>
                      </div>

                      <h5 className="text-xs font-bold text-white truncate max-w-[240px]">
                        {item.formData.title}
                      </h5>

                      <div className="flex items-center gap-2 text-[10px] text-white/50 mt-0.5">
                        <span>{item.formData.locationName}</span>
                        <span>•</span>
                        <span>{new Date(item.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
                        {item.retryCount > 0 && <span>• Tries: {item.retryCount}</span>}
                      </div>

                      {item.lastError && (
                        <p className="text-[10px] text-red-400 mt-1 font-mono line-clamp-1">
                          Error: {item.lastError}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Single Action Buttons */}
                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    {item.syncStatus !== "synced" && (
                      <button
                        type="button"
                        onClick={() => handleSyncSingle(item)}
                        disabled={isItemSyncing || !isOnline}
                        className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider bg-orange-500/20 hover:bg-orange-500/30 text-orange-300 border border-orange-500/40 flex items-center gap-1 transition-all cursor-pointer disabled:opacity-40"
                      >
                        <span className={`material-symbols-outlined text-[13px] ${isItemSyncing ? "animate-spin" : ""}`}>
                          {isItemSyncing ? "refresh" : "sync"}
                        </span>
                        {isItemSyncing ? "Syncing" : "Sync"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 rounded-lg text-white/40 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                      title="Discard queued report"
                    >
                      <span className="material-symbols-outlined text-[15px]">delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
