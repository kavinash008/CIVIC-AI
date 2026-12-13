import { Capacitor } from '@capacitor/core';
import { Network, ConnectionStatus } from '@capacitor/network';
import { getApiBaseUrl } from './apiConfig';

export type ConnectionUiState =
  | 'OFFLINE_SAVED_LOCALLY'
  | 'ONLINE_PENDING_INTEGRATION'
  | 'ONLINE_SERVER_AVAILABLE'
  | 'LOCAL_SAVE_ERROR';

export interface NetworkSnapshot {
  connected: boolean;
  connectionType: string;
  serverConfigured: boolean;
  uiState: ConnectionUiState;
}

export type NetworkListener = (snapshot: NetworkSnapshot) => void;

/**
 * Checks whether a verified backend API base URL is explicitly configured.
 * Until Phase 4 provides a verified backend contract, this remains false
 * so the app does not confuse internet access with government submission.
 */
export function isBackendServerConfigured(): boolean {
  return Boolean(getApiBaseUrl());
}

export function deriveConnectionUiState(
  connected: boolean,
  serverConfigured: boolean,
  hasLocalError: boolean = false
): ConnectionUiState {
  if (hasLocalError) return 'LOCAL_SAVE_ERROR';
  if (!connected) return 'OFFLINE_SAVED_LOCALLY';
  return serverConfigured ? 'ONLINE_SERVER_AVAILABLE' : 'ONLINE_PENDING_INTEGRATION';
}

export class NetworkService {
  private current: NetworkSnapshot = {
    connected: typeof navigator !== 'undefined' ? navigator.onLine : false,
    connectionType: 'unknown',
    serverConfigured: isBackendServerConfigured(),
    uiState: deriveConnectionUiState(
      typeof navigator !== 'undefined' ? navigator.onLine : false,
      isBackendServerConfigured()
    ),
  };
  private listeners = new Set<NetworkListener>();
  private initialized = false;
  private capListenerHandle: { remove: () => Promise<void> } | null = null;

  async initialize(): Promise<NetworkSnapshot> {
    if (this.initialized) return this.current;
    this.initialized = true;

    const serverConfigured = isBackendServerConfigured();

    if (Capacitor.isNativePlatform()) {
      try {
        const status = await Network.getStatus();
        this.updateStatus(status.connected, status.connectionType, serverConfigured);
        this.capListenerHandle = await Network.addListener(
          'networkStatusChange',
          (nextStatus: ConnectionStatus) => {
            this.updateStatus(nextStatus.connected, nextStatus.connectionType, isBackendServerConfigured());
          }
        );
        return this.current;
      } catch {
        // Fallback to browser navigator.onLine if plugin call fails
      }
    }

    if (typeof window !== 'undefined') {
      const onOnline = () => this.updateStatus(true, 'browser', isBackendServerConfigured());
      const onOffline = () => this.updateStatus(false, 'none', isBackendServerConfigured());
      window.addEventListener('online', onOnline);
      window.addEventListener('offline', onOffline);
      this.updateStatus(navigator.onLine, navigator.onLine ? 'browser' : 'none', serverConfigured);
    }

    return this.current;
  }

  private updateStatus(connected: boolean, connectionType: string, serverConfigured: boolean): void {
    this.current = {
      connected,
      connectionType,
      serverConfigured,
      uiState: deriveConnectionUiState(connected, serverConfigured),
    };
    this.listeners.forEach((cb) => cb(this.current));
  }

  getSnapshot(): NetworkSnapshot {
    return this.current;
  }

  subscribe(listener: NetworkListener): () => void {
    this.listeners.add(listener);
    listener(this.current);
    return () => {
      this.listeners.delete(listener);
    };
  }

  async destroy(): Promise<void> {
    if (this.capListenerHandle) {
      await this.capListenerHandle.remove();
      this.capListenerHandle = null;
    }
    this.listeners.clear();
    this.initialized = false;
  }
}

export const networkService = new NetworkService();
