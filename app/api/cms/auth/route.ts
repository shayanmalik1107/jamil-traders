import { NextRequest, NextResponse } from 'next/server';
import {
  getCmsDb,
  saveCmsDb,
  hashPassword,
  createAdminSessionToken,
  verifyAdminSessionToken,
  appendAuditLog,
} from '@/lib/cms-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const token = req.cookies.get('jt_admin_session')?.value;
  const session = verifyAdminSessionToken(token);
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }

  const db = await getCmsDb();
  const user = db.adminUsers.find((u) => u.email.toLowerCase() === session.email.toLowerCase());
  if (!user) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      lastLoginAt: user.lastLoginAt,
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, email, password, currentPassword, newPassword, name } = body;

    if (action === 'logout') {
      const res = NextResponse.json({ success: true });
      res.cookies.set('jt_admin_session', '', {
        httpOnly: true,
        path: '/',
        maxAge: 0,
      });
      return res;
    }

    if (action === 'change_password') {
      const token = req.cookies.get('jt_admin_session')?.value;
      const session = verifyAdminSessionToken(token);
      if (!session) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
      }
      const db = await getCmsDb();
      const user = db.adminUsers.find((u) => u.email.toLowerCase() === session.email.toLowerCase());
      if (!user) {
        return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
      }
      if (user.passwordHash !== hashPassword(currentPassword || '')) {
        return NextResponse.json({ success: false, error: 'Current password is incorrect.' }, { status: 400 });
      }
      if (!newPassword || newPassword.length < 6) {
        return NextResponse.json({ success: false, error: 'New password must be at least 6 characters.' }, { status: 400 });
      }
      user.passwordHash = hashPassword(newPassword);
      if (name && name.trim()) {
        user.name = name.trim();
      }
      appendAuditLog(db, {
        actor: user.name,
        action: 'SETTINGS',
        section: 'Security',
        summary: `Updated admin credentials for ${user.email}`,
      });
      await saveCmsDb(db);
      return NextResponse.json({ success: true, message: 'Password updated successfully.' });
    }

    const db = await getCmsDb();
    const user = db.adminUsers.find(
      (u) => u.email.toLowerCase() === String(email || '').trim().toLowerCase()
    );

    if (!user || user.passwordHash !== hashPassword(String(password || ''))) {
      return NextResponse.json(
        { success: false, error: 'Invalid admin email or password.' },
        { status: 401 }
      );
    }

    user.lastLoginAt = new Date().toISOString();
    appendAuditLog(db, {
      actor: user.name,
      action: 'LOGIN',
      section: 'Authentication',
      summary: `${user.name} (${user.role}) signed in to the Admin Panel.`,
    });
    await saveCmsDb(db);

    const token = createAdminSessionToken(user.email, user.role);
    const res = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        lastLoginAt: user.lastLoginAt,
      },
    });

    res.cookies.set('jt_admin_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Authentication error' },
      { status: 500 }
    );
  }
}
