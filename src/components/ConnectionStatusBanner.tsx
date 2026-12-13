import React from 'react';
import { ConnectionUiState, NetworkSnapshot } from '../services/networkService';

interface ConnectionStatusBannerProps {
  network: NetworkSnapshot;
  pendingCount: number;
  hasLocalError?: boolean;
  isPersistentStorage?: boolean;
}

const STATE_CONFIG: Record<
  ConnectionUiState,
  { label: string; dotClass: string; badgeClass: string; icon: string }
> = {
  OFFLINE_SAVED_LOCALLY: {
    label: 'Offline – Saved locally',
    dotClass: 'bg-amber-400',
    badgeClass: 'bg-amber-500/15 border-amber-500/40 text-amber-200',
    icon: 'cloud_off',
  },
  ONLINE_PENDING_INTEGRATION: {
    label: 'Pending – Waiting for server integration',
    dotClass: 'bg-sky-400',
    badgeClass: 'bg-sky-500/15 border-sky-500/40 text-sky-200',
    icon: 'schedule_send',
  },
  ONLINE_SERVER_AVAILABLE: {
    label: 'Online – Server connection available',
    dotClass: 'bg-emerald-400',
    badgeClass: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200',
    icon: 'cloud_done',
  },
  LOCAL_SAVE_ERROR: {
    label: 'Error – Local save failed',
    dotClass: 'bg-red-400',
    badgeClass: 'bg-red-500/15 border-red-500/40 text-red-200',
    icon: 'error',
  },
};

export const ConnectionStatusBanner: React.FC<ConnectionStatusBannerProps> = ({
  network,
  pendingCount,
  hasLocalError = false,
  isPersistentStorage = true,
}) => {
  const effectiveState: ConnectionUiState = hasLocalError ? 'LOCAL_SAVE_ERROR' : network.uiState;
  const cfg = STATE_CONFIG[effectiveState];

  return (
    <div className="w-full max-w-7xl mx-auto px-4 pt-2">
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl border text-[11px] font-semibold ${cfg.badgeClass}`}
      >
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${cfg.dotClass}`} />
          <span className="material-symbols-outlined text-sm">{cfg.icon}</span>
          <span>{cfg.label}</span>
        </div>

        <div className="flex items-center gap-3 text-[10px] opacity-90">
          {pendingCount > 0 && (
            <span className="font-mono bg-black/30 px-2 py-0.5 rounded-md">
              Sync Queue: {pendingCount} pending
            </span>
          )}
          {!isPersistentStorage && (
            <span className="hidden sm:inline text-white/60">
              Browser dev adapter (in-memory; Android uses SQLite)
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
