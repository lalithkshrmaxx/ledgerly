import { Capacitor, registerPlugin } from '@capacitor/core';

const AutoTrackNative = registerPlugin('AutoTrack');

export const isAutoTrackSupported = () => Capacitor.getPlatform() === 'android';

export async function getAutoTrackStatus() {
  if (!isAutoTrackSupported()) {
    return {
      supported: false,
      permissionGranted: false,
      enabled: false,
      pendingCount: 0,
      detectedCount: 0,
      lastEvent: '',
    };
  }
  const status = await AutoTrackNative.getStatus();
  return { supported: true, ...status };
}

export async function openNotificationAccessSettings() {
  if (!isAutoTrackSupported()) return;
  await AutoTrackNative.openNotificationSettings();
}

export async function setAutoTrackEnabled(enabled) {
  if (!isAutoTrackSupported()) return { enabled: false };
  return AutoTrackNative.setEnabled({ enabled: Boolean(enabled) });
}

export async function drainPendingAutoTransactions() {
  if (!isAutoTrackSupported()) return [];
  const res = await AutoTrackNative.drainPendingTransactions();
  return Array.isArray(res?.transactions) ? res.transactions : [];
}

export async function simulateAutoTrackNotification(text, appName = 'Google Pay') {
  if (!isAutoTrackSupported()) {
    throw new Error('Auto-tracking notifications is available in the Android app.');
  }
  return AutoTrackNative.simulateTestNotification({ text, appName });
}

export function attachAutoTrackListener(onDetected) {
  if (!isAutoTrackSupported()) return () => {};
  let removed = false;
  let handle = null;
  AutoTrackNative.addListener('txDetected', () => {
    onDetected?.();
  }).then((h) => {
    if (removed) h.remove();
    else handle = h;
  });
  return () => {
    removed = true;
    handle?.remove();
  };
}
