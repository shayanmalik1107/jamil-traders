import { NextRequest, NextResponse } from 'next/server';
import {
  getCmsDb,
  saveCmsDb,
  verifyAdminSessionToken,
  appendAuditLog,
  buildDefaultDatabase,
  createEmptyDailySnapshot,
  getStorageModeSummary,
} from '@/lib/cms-store';
import { CmsDatabase } from '@/lib/cms-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function getAuthenticatedActor(
  req: NextRequest
): Promise<{ name: string; email: string; role: string; db: CmsDatabase } | null> {
  const token = req.cookies.get('jt_admin_session')?.value;
  const session = verifyAdminSessionToken(token);
  if (!session) return null;
  const db = await getCmsDb();
  const user = db.adminUsers.find((u) => u.email.toLowerCase() === session.email.toLowerCase());
  return {
    name: user?.name || session.email,
    email: session.email,
    role: user?.role || session.role,
    db,
  };
}

export async function GET(req: NextRequest) {
  const auth = await getAuthenticatedActor(req);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { db } = auth;
  const safeUsers = db.adminUsers.map(({ passwordHash, ...rest }) => rest);

  return NextResponse.json({
    ...db,
    adminUsers: safeUsers,
    storageStatus: getStorageModeSummary(),
  });
}

export async function POST(req: NextRequest) {
  const auth = await getAuthenticatedActor(req);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { action } = body;
    const { db, ...actor } = auth;
    const nowIso = new Date().toISOString();

    switch (action) {
      case 'upsert_product': {
        const product = body.product;
        if (!product || !product.name) {
          return NextResponse.json({ error: 'Product name is required.' }, { status: 400 });
        }
        const id = product.id || `prod-${Date.now()}`;
        const existingIdx = db.products.findIndex((p) => p.id === id);
        const record = {
          ...product,
          id,
          updatedAt: nowIso,
          viewsCount: existingIdx >= 0 ? (product.viewsCount ?? db.products[existingIdx].viewsCount) : 0,
          listAddsCount: existingIdx >= 0 ? (product.listAddsCount ?? db.products[existingIdx].listAddsCount) : 0,
          quotedUnitsCount: existingIdx >= 0 ? (product.quotedUnitsCount ?? db.products[existingIdx].quotedUnitsCount) : 0,
        };
        if (existingIdx >= 0) {
          db.products[existingIdx] = record;
          appendAuditLog(db, {
            actor: actor.name,
            action: 'UPDATE',
            section: 'Products',
            summary: `Updated luminaire "${record.name}" (${record.sku || record.id})`,
          });
        } else {
          db.products.unshift(record);
          appendAuditLog(db, {
            actor: actor.name,
            action: 'CREATE',
            section: 'Products',
            summary: `Created new luminaire "${record.name}" (${record.category})`,
          });
        }
        await saveCmsDb(db);
        return NextResponse.json({ success: true, product: record, products: db.products });
      }

      case 'delete_product': {
        const { id } = body;
        const target = db.products.find((p) => p.id === id);
        db.products = db.products.filter((p) => p.id !== id);
        appendAuditLog(db, {
          actor: actor.name,
          action: 'DELETE',
          section: 'Products',
          summary: `Deleted luminaire "${target?.name || id}"`,
        });
        await saveCmsDb(db);
        return NextResponse.json({ success: true, products: db.products });
      }

      case 'upsert_project': {
        const project = body.project;
        if (!project || !project.title) {
          return NextResponse.json({ error: 'Project title is required.' }, { status: 400 });
        }
        const id = project.id || `proj-${Date.now()}`;
        const existingIdx = db.projects.findIndex((p) => p.id === id);
        const record = {
          ...project,
          id,
          updatedAt: nowIso,
          viewsCount: existingIdx >= 0 ? (project.viewsCount ?? db.projects[existingIdx].viewsCount) : 0,
        };
        if (existingIdx >= 0) {
          db.projects[existingIdx] = record;
          appendAuditLog(db, {
            actor: actor.name,
            action: 'UPDATE',
            section: 'Projects',
            summary: `Updated case study "${record.title}" (${record.location})`,
          });
        } else {
          db.projects.unshift(record);
          appendAuditLog(db, {
            actor: actor.name,
            action: 'CREATE',
            section: 'Projects',
            summary: `Published new case study "${record.title}"`,
          });
        }
        await saveCmsDb(db);
        return NextResponse.json({ success: true, project: record, projects: db.projects });
      }

      case 'delete_project': {
        const { id } = body;
        const target = db.projects.find((p) => p.id === id);
        db.projects = db.projects.filter((p) => p.id !== id);
        appendAuditLog(db, {
          actor: actor.name,
          action: 'DELETE',
          section: 'Projects',
          summary: `Removed case study "${target?.title || id}"`,
        });
        await saveCmsDb(db);
        return NextResponse.json({ success: true, projects: db.projects });
      }

      case 'update_inquiry': {
        const { inquiry } = body;
        const idx = db.inquiries.findIndex((i) => i.id === inquiry.id);
        if (idx >= 0) {
          db.inquiries[idx] = { ...db.inquiries[idx], ...inquiry, updatedAt: nowIso };
          appendAuditLog(db, {
            actor: actor.name,
            action: 'STATUS_CHANGE',
            section: 'Inquiries',
            summary: `Updated inquiry ${inquiry.id} (${db.inquiries[idx].name}) — status: ${db.inquiries[idx].status}`,
          });
        } else {
          const newId = `INQ-${1001 + db.inquiries.length}`;
          db.inquiries.unshift({
            ...inquiry,
            id: newId,
            createdAt: nowIso,
            updatedAt: nowIso,
            emailSent: false,
            source: inquiry.source || 'Manual CRM Entry',
          });
          appendAuditLog(db, {
            actor: actor.name,
            action: 'CREATE',
            section: 'Inquiries',
            summary: `Logged manual project inquiry ${newId} for ${inquiry.name}`,
          });
        }
        await saveCmsDb(db);
        return NextResponse.json({ success: true, inquiries: db.inquiries });
      }

      case 'delete_inquiry': {
        const { id } = body;
        db.inquiries = db.inquiries.filter((i) => i.id !== id);
        appendAuditLog(db, {
          actor: actor.name,
          action: 'DELETE',
          section: 'Inquiries',
          summary: `Deleted inquiry ${id}`,
        });
        await saveCmsDb(db);
        return NextResponse.json({ success: true, inquiries: db.inquiries });
      }

      case 'update_quote': {
        const { quote } = body;
        const idx = db.quotes.findIndex((q) => q.id === quote.id);
        if (idx >= 0) {
          db.quotes[idx] = { ...db.quotes[idx], ...quote, updatedAt: nowIso };
          appendAuditLog(db, {
            actor: actor.name,
            action: 'STATUS_CHANGE',
            section: 'Quotes',
            summary: `Updated BOQ Quote ${quote.id} (${db.quotes[idx].name}) — status: ${db.quotes[idx].status}`,
          });
          await saveCmsDb(db);
        }
        return NextResponse.json({ success: true, quotes: db.quotes });
      }

      case 'delete_quote': {
        const { id } = body;
        db.quotes = db.quotes.filter((q) => q.id !== id);
        appendAuditLog(db, {
          actor: actor.name,
          action: 'DELETE',
          section: 'Quotes',
          summary: `Deleted BOQ quote ${id}`,
        });
        await saveCmsDb(db);
        return NextResponse.json({ success: true, quotes: db.quotes });
      }

      case 'save_section': {
        const { section, data, summary } = body as {
          section: keyof CmsDatabase;
          data: any;
          summary?: string;
        };
        const allowedSections: (keyof CmsDatabase)[] = [
          'products',
          'projects',
          'heroBanners',
          'heroCopy',
          'spotlightCollections',
          'statNumbers',
          'certificates',
          'partnerLogos',
          'expertiseAreas',
          'industries',
          'clientDirectory',
          'timeline',
          'principles',
          'teamMembers',
          'aboutCopy',
          'settings',
        ];
        if (!allowedSections.includes(section)) {
          return NextResponse.json({ error: `Invalid section: ${String(section)}` }, { status: 400 });
        }
        (db as any)[section] = data;
        appendAuditLog(db, {
          actor: actor.name,
          action: 'UPDATE',
          section: String(section),
          summary: summary || `Saved updates to ${String(section)}`,
        });
        await saveCmsDb(db);
        return NextResponse.json({ success: true, [section]: data, lastUpdatedAt: db.lastUpdatedAt });
      }

      case 'clear_seed_analytics': {
        const todayKey = nowIso.slice(0, 10);
        db.analyticsEvents = [];
        db.dailyAnalytics = [createEmptyDailySnapshot(todayKey)];
        db.products.forEach((p) => {
          p.viewsCount = 0;
          p.listAddsCount = 0;
          p.quotedUnitsCount = 0;
        });
        db.projects.forEach((p) => {
          p.viewsCount = 0;
        });
        appendAuditLog(db, {
          actor: actor.name,
          action: 'RESET',
          section: 'Analytics',
          summary: 'Reset all analytics and product/project view counters to 0.',
        });
        await saveCmsDb(db);
        return NextResponse.json({
          success: true,
          dailyAnalytics: db.dailyAnalytics,
          analyticsEvents: db.analyticsEvents,
          products: db.products,
          projects: db.projects,
        });
      }

      case 'reset_defaults': {
        const preserveLeads = body.preserveLeads !== false;
        const fresh = buildDefaultDatabase();
        fresh.adminUsers = db.adminUsers;
        if (preserveLeads) {
          fresh.inquiries = db.inquiries;
          fresh.quotes = db.quotes;
        }
        appendAuditLog(fresh, {
          actor: actor.name,
          action: 'RESET',
          section: 'CMS Core',
          summary: `Reset CMS catalogue and site content to factory defaults${preserveLeads ? ' (leads preserved)' : ''}.`,
        });
        await saveCmsDb(fresh);
        const safeUsers = fresh.adminUsers.map(({ passwordHash, ...rest }) => rest);
        return NextResponse.json({ success: true, db: { ...fresh, adminUsers: safeUsers } });
      }

      case 'import_db': {
        const imported = body.db as Partial<CmsDatabase>;
        if (!imported || !Array.isArray(imported.products) || !Array.isArray(imported.projects)) {
          return NextResponse.json({ error: 'Invalid CMS backup JSON structure.' }, { status: 400 });
        }
        const merged: CmsDatabase = {
          ...db,
          ...imported,
          adminUsers: db.adminUsers,
        };
        appendAuditLog(merged, {
          actor: actor.name,
          action: 'SETTINGS',
          section: 'Backup & Restore',
          summary: 'Imported CMS JSON backup file.',
        });
        await saveCmsDb(merged);
        const safeUsers = merged.adminUsers.map(({ passwordHash, ...rest }) => rest);
        return NextResponse.json({ success: true, db: { ...merged, adminUsers: safeUsers } });
      }

      default:
        return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
    }
  } catch (err: any) {
    console.error('CMS Admin API Error:', err);
    return NextResponse.json(
      { error: err?.message || 'Internal CMS error' },
      { status: 500 }
    );
  }
}
