import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Geolocation } from '@capacitor/geolocation';
import { Keyboard } from '@capacitor/keyboard';
import { StatusBar, Style } from '@capacitor/status-bar';

export interface NativeLifecycleOptions {
  onBackButton: () => boolean; // return true if handled, false to exit app
  onForeground?: () => void;
}

export async function initializeNativePlatform(
  options: NativeLifecycleOptions
): Promise<() => void> {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  const cleanupFns: Array<() => Promise<void>> = [];

  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#080c14' });
    await StatusBar.setOverlaysWebView({ overlay: false });
  } catch {
    // Ignore on platforms where StatusBar is unavailable
  }

  try {
    const backHandle = await CapApp.addListener('backButton', ({ canGoBack }) => {
      const handled = options.onBackButton();
      if (!handled) {
        if (canGoBack) {
          window.history.back();
        } else {
          void CapApp.exitApp();
        }
      }
    });
    cleanupFns.push(() => backHandle.remove());
  } catch {
    // Ignore listener setup failure
  }

  try {
    const stateHandle = await CapApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive && options.onForeground) {
        options.onForeground();
      }
    });
    cleanupFns.push(() => stateHandle.remove());
  } catch {
    // Ignore
  }

  try {
    const showHandle = await Keyboard.addListener('keyboardWillShow', () => {
      document.body.dataset.keyboardOpen = 'true';
    });
    const hideHandle = await Keyboard.addListener('keyboardWillHide', () => {
      delete document.body.dataset.keyboardOpen;
    });
    cleanupFns.push(() => showHandle.remove());
    cleanupFns.push(() => hideHandle.remove());
  } catch {
    // Ignore
  }

  return () => {
    cleanupFns.forEach((fn) => {
      void fn().catch(() => {});
    });
  };
}

export type CapturePhotoResult =
  | { ok: true; dataUrl: string }
  | { ok: false; permissionDenied?: boolean; cancelled?: boolean; error: string };

/**
 * Requests Camera/Photos permission only when invoked by the user and captures/selects an image.
 */
export async function captureEvidencePhoto(
  mode: 'camera' | 'photos'
): Promise<CapturePhotoResult> {
  try {
    const permStatus = await Camera.checkPermissions();
    const targetPerm = mode === 'camera' ? permStatus.camera : permStatus.photos;

    if (targetPerm === 'denied') {
      const requested = await Camera.requestPermissions({
        permissions: [mode === 'camera' ? 'camera' : 'photos'],
      });
      const updated = mode === 'camera' ? requested.camera : requested.photos;
      if (updated === 'denied') {
        return {
          ok: false,
          permissionDenied: true,
          error: `${mode === 'camera' ? 'Camera' : 'Photo library'} permission was denied. Enable it in Android App Settings.`,
        };
      }
    }

    const photo = await Camera.getPhoto({
      quality: 80,
      allowEditing: false,
      resultType: CameraResultType.DataUrl,
      source: mode === 'camera' ? CameraSource.Camera : CameraSource.Photos,
    });

    if (!photo.dataUrl) {
      return { ok: false, error: 'No image data returned by device.' };
    }

    return { ok: true, dataUrl: photo.dataUrl };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes('cancel')) {
      return { ok: false, cancelled: true, error: 'Photo selection cancelled.' };
    }
    return { ok: false, error: msg };
  }
}

export type GpsLocationResult =
  | { ok: true; latitude: number; longitude: number; accuracy: number }
  | { ok: false; permissionDenied?: boolean; error: string };

/**
 * Requests GPS permission only when requested and returns real device coordinates.
 * Never fabricates fallback coordinates.
 */
export async function getCurrentGpsCoordinates(): Promise<GpsLocationResult> {
  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await Geolocation.checkPermissions();
      if (perm.location === 'denied' || perm.coarseLocation === 'denied') {
        const req = await Geolocation.requestPermissions();
        if (req.location === 'denied' && req.coarseLocation === 'denied') {
          return {
            ok: false,
            permissionDenied: true,
            error: 'Location permission denied. Enable GPS access in Android App Settings.',
          };
        }
      }

      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 12000,
      });

      return {
        ok: true,
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: Math.round(pos.coords.accuracy || 0),
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to read GPS coordinates.',
      };
    }
  }

  if (typeof navigator !== 'undefined' && navigator.geolocation) {
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            ok: true,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: Math.round(pos.coords.accuracy || 0),
          });
        },
        (err) => {
          resolve({
            ok: false,
            permissionDenied: err.code === 1,
            error:
              err.code === 1
                ? 'Location permission denied.'
                : 'GPS signal unavailable. Enter address or pick on map manually.',
          });
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
      );
    });
  }

  return { ok: false, error: 'Geolocation is not supported on this device.' };
}
