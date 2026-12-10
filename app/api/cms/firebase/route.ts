import { NextRequest, NextResponse } from 'next/server';
import {
  getCmsDb,
  saveCmsDb,
  verifyAdminSessionToken,
  getStorageModeSummary,
  appendAuditLog,
} from '@/lib/cms-store';
import { FIREBASE_CONFIG, rtdbSet, rtdbGet } from '@/lib/firebase-config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const token = req.cookies.get('jt_admin_session')?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json({
    ...getStorageModeSummary(),
    isVercelRuntime: Boolean(process.env.VERCEL),
  });
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get('jt_admin_session')?.value;
  const session = verifyAdminSessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { action } = body;

    if (action === 'test_connection') {
      const start = Date.now();
      const pingTs = new Date().toISOString();
      await rtdbSet('jamil_traders_healthcheck', {
        pingAt: pingTs,
        by: session.email,
      });
      const check = await rtdbGet<{ pingAt: string }>('jamil_traders_healthcheck');
      const latencyMs = Date.now() - start;

      return NextResponse.json({
        success: true,
        projectId: FIREBASE_CONFIG.projectId,
        databaseURL: FIREBASE_CONFIG.databaseURL,
        verifiedTimestamp: check?.pingAt || pingTs,
        latencyMs,
      });
    }

    if (action === 'force_sync') {
      const db = await getCmsDb();
      appendAuditLog(db, {
        actor: session.email,
        action: 'SETTINGS',
        section: 'Firebase Realtime DB',
        summary: `Verified & synchronized CMS database to ${FIREBASE_CONFIG.databaseURL}`,
      });
      await saveCmsDb(db);
      return NextResponse.json({
        success: true,
        projectId: FIREBASE_CONFIG.projectId,
        databaseURL: FIREBASE_CONFIG.databaseURL,
      });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    console.error('Firebase RTDB API error:', err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || 'Failed communicating with Firebase Realtime Database.',
      },
      { status: 500 }
    );
  }
}
