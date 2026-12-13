import React, { useState, useEffect } from "react";
import { ComplaintRecord, SyncQueueRecord } from "../db";
import { civicOfflineService } from "../services/civicOfflineService";
import { networkService, NetworkSnapshot } from "../services/networkService";
import { CivicIssue } from "../types";

interface OfflineQueueManagerProps {
  onIssueSynced?: (newIssue: CivicIssue) => void;
  onRefreshAllIssues?: () => void;
}

interface QueueDisplayItem {
  queueRecord: SyncQueueRecord;
  complaint: ComplaintRecord | null;
}

export const OfflineQueueManager: React.FC<OfflineQueueManagerProps> = ({
  onRefreshAllIssues,
}) => {
  const [items, setItems] = useState<QueueDisplayItem[]>([]);
  const [network, setNetwork] = useState<NetworkSnapshot>(networkService.getSnapshot());
  const [isSyncingAll, setIsSyncingAll] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [lastSyncResult, setLastSyncResult] = useState<string | null>(null);

  const refreshQueue = async () => {
    try {
      const [queueRows, complaints] = await Promise.all([
        civicOfflineService.listSyncQueue(),
        civicOfflineService.listLocalComplaints(),
      ]);
      const byId = new Map(complaints.map((c) => [c.id, c]));
      setItems(
        queueRows.map((q) => ({
          queueRecord: q,
          complaint: byId.get(q.entity_id) ?? null,
        }))
      );
    } catch {
      // Database may not be initialized yet during initial mount
    }
  };

  useEffect(() => {
    void refreshQueue();
    const unsubDb = civicOfflineService.subscribe(() => {
      void refreshQueue();
    });
    const unsubNet = networkService.subscribe((snap) => {
      setNetwork(snap);
    });
    return () => {
      unsubDb();
      unsubNet();
    };
  }, []);

  const handleCheckSync = async () => {
    if (isSyncingAll) return;
    setIsSyncingAll(true);
    try {
      const summary = await civicOfflineService.processSyncQueue();
      if (summary.deferredUnconfigured > 0) {
        setLastSyncResult(
          `Pending server integration: ${summary.deferredUnconfigured} complaint(s) remain safely saved on this device.`
        );
      } else if (summary.synced > 0) {
        setLastSyncResult(`Synchronized ${summary.synced} complaint(s) to backend.`);
        onRefreshAllIssues?.();
      } else if (summary.failed > 0) {
        setLastSyncResult(`${summary.failed} complaint(s) failed to sync and will be retried.`);
      } else {
        setLastSyncResult("No pending complaints in local sync queue.");
      }
      await refreshQueue();
    } catch (err) {
      setLastSyncResult(
        `Sync check error: ${err instanceof Error ? err.message : "Unknown error"}`
      );
    } finally {
      setIsSyncingAll(false);
    }
  };

  const handleDelete = async (complaintId: string) => {
    await civicOfflineService.deleteLocalComplaint(complaintId);
    await refreshQueue();
    onRefreshAllIssues?.();
  };

  const pendingCount = items.length;
  const isOnline = network.connected;

  if (pendingCount === 0 && isOnline) {
    return null;
  }

  return (
    <div className="glass-card rounded-2xl p-4 border border-white/10 space-y-3 transition-all mb-4 text-left">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center ${
              !isOnline
                ? "bg-red-500/20 text-red-400 border border-red-500/40"
                : pendingCount > 0
                ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">
              {!isOnline ? "wifi_off" : pendingCount > 0 ? "schedule_send" : "cloud_done"}
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-extrabold text-white uppercase tracking-wider">
                {!isOnline ? "Offline – Saved locally" : "Local Sync Queue"}
              </h4>
              <span
                className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                  !isOnline
                    ? "bg-red-500/20 text-red-300 border-red-500/40"
                    : network.serverConfigured
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                    : "bg-sky-500/20 text-sky-300 border-sky-500/40"
                }`}
              >
                {!isOnline
                  ? "Offline"
                  : network.serverConfigured
                  ? "Online"
                  : "Pending Server Integration"}
              </span>

              {pendingCount > 0 && (
                <span className="text-[9px] font-black bg-orange-500/20 text-orange-300 border border-orange-500/40 px-2 py-0.5 rounded-full">
                  {pendingCount} Pending
                </span>
              )}
            </div>

            <p className="text-[11px] text-white/60">
              {!isOnline
                ? "Device is offline. Complaints are saved locally in SQLite."
                : network.serverConfigured
                ? "Pending complaints are ready to sync with the configured backend."
                : "Complaints are saved locally on this device. Waiting for verified backend integration."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {pendingCount > 0 && isOnline && (
            <button
              type="button"
              onClick={handleCheckSync}
              disabled={isSyncingAll}
              className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-black text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <span className={`material-symbols-outlined text-[16px] ${isSyncingAll ? "animate-spin" : ""}`}>
                sync
              </span>
              {isSyncingAll ? "Checking..." : "Check Sync"}
            </button>
          )}

          {pendingCount > 0 && (
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              className="text-white/70 hover:text-white p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer text-xs flex items-center gap-1"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider hidden sm:inline">
                Queue ({pendingCount})
              </span>
              <span className="material-symbols-outlined text-[18px]">
                {isExpanded ? "expand_less" : "expand_more"}
              </span>
            </button>
          )}
        </div>
      </div>

      {lastSyncResult && (
        <div className="text-[11px] text-orange-300/90 bg-orange-500/10 px-3 py-2 rounded-xl border border-orange-500/20 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-sm text-orange-400">info</span>
            {lastSyncResult}
          </span>
          <button
            type="button"
            onClick={() => setLastSyncResult(null)}
            aria-label="Dismiss sync status message"
            className="text-white/40 hover:text-white text-xs cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            ✕
          </button>
        </div>
      )}

      {isExpanded && items.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-white/10">
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {items.map(({ queueRecord, complaint }) => (
              <div
                key={queueRecord.id}
                className="p-3 rounded-xl border bg-white/5 border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-[10px] font-mono font-bold text-orange-400">
                      {complaint?.reference_id || queueRecord.entity_id}
                    </span>
                    <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded border bg-amber-500/20 text-amber-300 border-amber-500/40">
                      {complaint?.local_status || "QUEUED_FOR_SYNC"}
                    </span>
                  </div>

                  <h5 className="text-xs font-bold text-white truncate max-w-[260px]">
                    {complaint?.title || "Local Complaint"}
                  </h5>

                  <div className="flex items-center gap-2 text-[10px] text-white/50 mt-0.5">
                    <span>{complaint?.address || "Local coordinates"}</span>
                    <span>•</span>
                    <span>
                      {new Date(queueRecord.created_at).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    {queueRecord.retry_count > 0 && <span>• Tries: {queueRecord.retry_count}</span>}
                  </div>

                  {queueRecord.last_error && (
                    <p className="text-[10px] text-red-400 mt-1 font-mono line-clamp-1">
                      Last Error: {queueRecord.last_error}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(queueRecord.entity_id)}
                  aria-label={`Delete local complaint ${complaint?.reference_id || queueRecord.entity_id}`}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-white/40 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer self-end sm:self-center"
                  title="Delete local complaint"
                >
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
