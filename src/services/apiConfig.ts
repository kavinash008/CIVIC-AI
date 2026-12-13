import { Capacitor } from '@capacitor/core';

/**
 * Resolves the configured backend API base URL.
 * On Android devices, `localhost` refers to the phone itself, NOT the developer's PC,
 * so localhost URLs are rejected on native platforms.
 */
export function getApiBaseUrl(): string | null {
  const raw =
    typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_CIVIC_API_BASE_URL;
  if (!raw || typeof raw !== 'string') return null;

  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return null;

  if (Capacitor.isNativePlatform()) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
        console.warn(
          'VITE_CIVIC_API_BASE_URL points to localhost, which is unreachable from an Android device.'
        );
        return null;
      }
    } catch {
      return null;
    }
  }

  return trimmed;
}

export function buildApiUrl(routePath: string): string | null {
  const base = getApiBaseUrl();
  if (!base) return null;
  const normalizedPath = routePath.startsWith('/') ? routePath : `/${routePath}`;
  return `${base}${normalizedPath}`;
}
