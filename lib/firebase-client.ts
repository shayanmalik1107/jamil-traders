'use client';

import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported, logEvent, Analytics } from 'firebase/analytics';
import { FIREBASE_CONFIG } from '@/lib/firebase-config';

let firebaseApp: FirebaseApp | null = null;
let firebaseAnalytics: Analytics | null = null;

export function getFirebaseBrowserApp(): FirebaseApp {
  if (!firebaseApp) {
    firebaseApp = getApps().length > 0 ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
  }
  return firebaseApp;
}

export async function initFirebaseBrowserAnalytics(): Promise<Analytics | null> {
  if (typeof window === 'undefined') return null;
  if (firebaseAnalytics) return firebaseAnalytics;
  try {
    const supported = await isSupported();
    if (!supported) return null;
    const app = getFirebaseBrowserApp();
    firebaseAnalytics = getAnalytics(app);
    return firebaseAnalytics;
  } catch {
    return null;
  }
}

export async function trackFirebaseAnalyticsEvent(
  eventName: string,
  params?: Record<string, any>
): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const analytics = await initFirebaseBrowserAnalytics();
    if (analytics) {
      logEvent(analytics, eventName, params);
    }
  } catch {
    // Ignore analytics client blockers (e.g. adblockers)
  }
}

