export const FIREBASE_CONFIG = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'AIzaSyAQ1joC9MEQzin-TTDszm1UTiUYLWRV5w8',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'jamil-traders.firebaseapp.com',
  databaseURL:
    process.env.FIREBASE_DATABASE_URL ||
    process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
    'https://jamil-traders-default-rtdb.firebaseio.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'jamil-traders',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'jamil-traders.firebasestorage.app',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '410471831465',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:410471831465:web:5b5e60d78ad2adbe8e16b8',
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || 'G-KP0F7YFHLT',
};

function buildRtdbUrl(subPath: string, query?: string): string {
  const base = FIREBASE_CONFIG.databaseURL.replace(/\/+$/, '');
  const cleanPath = subPath.replace(/^\/+/, '');
  const secret = process.env.FIREBASE_DATABASE_SECRET;
  const params: string[] = [];
  if (secret) params.push(`auth=${encodeURIComponent(secret)}`);
  if (query) params.push(query);
  const qs = params.length > 0 ? `?${params.join('&')}` : '';
  return `${base}/${cleanPath}.json${qs}`;
}

export async function rtdbGet<T = any>(subPath: string, query?: string): Promise<T | null> {
  const url = buildRtdbUrl(subPath, query);
  const res = await fetch(url, {
    method: 'GET',
    cache: 'no-store',
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Firebase RTDB GET /${subPath} failed (${res.status}): ${errText}`);
  }
  return (await res.json()) as T | null;
}

export async function rtdbSet<T = any>(subPath: string, value: T): Promise<void> {
  const url = buildRtdbUrl(subPath);
  const res = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
    cache: 'no-store',
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Firebase RTDB PUT /${subPath} failed (${res.status}): ${errText}`);
  }
}

export async function rtdbDelete(subPath: string): Promise<void> {
  const url = buildRtdbUrl(subPath);
  const res = await fetch(url, {
    method: 'DELETE',
    cache: 'no-store',
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Firebase RTDB DELETE /${subPath} failed (${res.status}): ${errText}`);
  }
}

