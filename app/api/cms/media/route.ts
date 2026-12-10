import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import {
  getCmsDb,
  saveCmsDb,
  verifyAdminSessionToken,
  appendAuditLog,
  MEDIA_COLLECTION,
} from '@/lib/cms-store';
import { rtdbGet, rtdbSet, rtdbDelete } from '@/lib/firebase-config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export interface MediaAssetItem {
  name: string;
  url: string;
  folder: string;
  type: 'image' | 'video' | 'audio' | 'vector';
  sizeBytes: number;
  modifiedAt: string;
  usedIn: string[];
  deletable: boolean;
}

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif']);
const VECTOR_EXTS = new Set(['.svg']);
const VIDEO_EXTS = new Set(['.mp4', '.mov', '.webm']);
const AUDIO_EXTS = new Set(['.mp3', '.wav', '.ogg']);

function classifyExt(ext: string): MediaAssetItem['type'] | null {
  const lower = ext.toLowerCase();
  if (IMAGE_EXTS.has(lower)) return 'image';
  if (VECTOR_EXTS.has(lower)) return 'vector';
  if (VIDEO_EXTS.has(lower)) return 'video';
  if (AUDIO_EXTS.has(lower)) return 'audio';
  return null;
}

export async function GET(req: NextRequest) {
  const token = req.cookies.get('jt_admin_session')?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = await getCmsDb();
  const usageMap = new Map<string, Set<string>>();
  const trackUsage = (rawUrl: string | undefined, label: string) => {
    if (!rawUrl) return;
    const clean = rawUrl.split('?')[0];
    if (!usageMap.has(clean)) usageMap.set(clean, new Set());
    usageMap.get(clean)!.add(label);
  };

  db.products.forEach((p) => {
    trackUsage(p.image, `Product: ${p.name}`);
    p.gallery?.forEach((g) => trackUsage(g, `Product: ${p.name}`));
    p.shapeImages?.forEach((s) => trackUsage(s, `Product: ${p.name}`));
    trackUsage(p.video, `Product Video: ${p.name}`);
  });
  db.projects.forEach((pr) => {
    trackUsage(pr.image, `Project: ${pr.title}`);
    trackUsage(pr.logo, `Project Logo: ${pr.title}`);
    pr.gallery?.forEach((g) => trackUsage(g, `Project: ${pr.title}`));
  });
  db.heroBanners.forEach((b) => {
    trackUsage(b.src, `Hero Banner: ${b.title}`);
    trackUsage(b.desktopSrc, `Hero Banner: ${b.title}`);
  });
  db.certificates.forEach((c) => trackUsage(c.image, `Certificate: ${c.title}`));
  db.partnerLogos.forEach((l) => trackUsage(l.src, `Client Logo: ${l.alt}`));
  db.teamMembers.forEach((m) => trackUsage(m.image, `Team: ${m.name}`));
  trackUsage(db.settings.logoUrl, 'Brand Logo');
  trackUsage(db.settings.faviconUrl, 'Favicon');
  trackUsage(db.aboutCopy.ceoImage, 'About CEO Feature');

  const assets: MediaAssetItem[] = [];

  // 1. Fetch Cloud Uploads from Firebase Realtime Database (cms_media_index)
  try {
    const cloudIndex = await rtdbGet<Record<string, any>>(`${MEDIA_COLLECTION}_index`);
    if (cloudIndex && typeof cloudIndex === 'object') {
      for (const [docId, d] of Object.entries(cloudIndex)) {
        if (!d) continue;
        const url = d.url || `/api/cms/media/file/${docId}`;
        const usages = usageMap.get(url);
        assets.push({
          name: d.name || docId,
          url,
          folder: 'uploads',
          type: d.type || 'image',
          sizeBytes: d.sizeBytes || 0,
          modifiedAt: d.createdAt || new Date().toISOString(),
          usedIn: usages ? Array.from(usages) : [],
          deletable: true,
        });
      }
    }
  } catch (err) {
    console.error('Warning reading RTDB cloud media index:', err);
  }

  // 2. Scan static /public files
  const publicDir = path.join(process.cwd(), 'public');
  const scanDir = (absDir: string, urlPrefix: string, folderLabel: string) => {
    if (!fs.existsSync(absDir)) return;
    const entries = fs.readdirSync(absDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      if (entry.isDirectory()) {
        if (entry.name === 'video_frames') continue;
        scanDir(path.join(absDir, entry.name), `${urlPrefix}/${entry.name}`, entry.name);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name);
        const assetType = classifyExt(ext);
        if (!assetType) continue;
        const fullPath = path.join(absDir, entry.name);
        const stat = fs.statSync(fullPath);
        const assetUrl = `${urlPrefix}/${entry.name}`;
        const usages = usageMap.get(assetUrl);
        assets.push({
          name: entry.name,
          url: assetUrl,
          folder: folderLabel,
          type: assetType,
          sizeBytes: stat.size,
          modifiedAt: stat.mtime.toISOString(),
          usedIn: usages ? Array.from(usages) : [],
          deletable: folderLabel === 'uploads',
        });
      }
    }
  };

  scanDir(publicDir, '', 'root');

  assets.sort((a, b) => {
    if (a.folder === 'uploads' && b.folder !== 'uploads') return -1;
    if (b.folder === 'uploads' && a.folder !== 'uploads') return 1;
    return b.usedIn.length - a.usedIn.length || a.name.localeCompare(b.name);
  });

  return NextResponse.json({
    assets,
    totalCount: assets.length,
    totalSizeBytes: assets.reduce((acc, a) => acc + a.sizeBytes, 0),
  });
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get('jt_admin_session')?.value;
  const session = verifyAdminSessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file || file.size === 0) {
      return NextResponse.json({ error: 'No file selected.' }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase();
    const assetType = classifyExt(ext);
    if (!assetType) {
      return NextResponse.json(
        { error: 'Unsupported media format. Upload PNG, JPG, WEBP, SVG, MP4, MOV, or WEBM.' },
        { status: 400 }
      );
    }

    if (file.size > 4 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Cloud media uploads via Realtime Database support files up to 4 MB.' },
        { status: 400 }
      );
    }

    const baseName = path
      .basename(file.name, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 48);
    const finalName = `${Date.now()}-${baseName || 'asset'}${ext}`;
    const docId = finalName.replace(/\./g, '_');
    const buf = Buffer.from(await file.arrayBuffer());
    const uploadedUrl = `/api/cms/media/file/${docId}`;
    const createdAt = new Date().toISOString();

    await rtdbSet(`${MEDIA_COLLECTION}/${docId}`, {
      name: finalName,
      url: uploadedUrl,
      type: assetType,
      contentType: file.type || 'image/jpeg',
      sizeBytes: buf.length,
      base64: buf.toString('base64'),
      createdAt,
    });

    await rtdbSet(`${MEDIA_COLLECTION}_index/${docId}`, {
      name: finalName,
      url: uploadedUrl,
      type: assetType,
      sizeBytes: buf.length,
      createdAt,
    });

    const db = await getCmsDb();
    appendAuditLog(db, {
      actor: session.email,
      action: 'UPLOAD',
      section: 'Media Library',
      summary: `Uploaded cloud media asset "${finalName}" (${(buf.length / 1024).toFixed(1)} KB) to Firebase RTDB`,
    });
    await saveCmsDb(db);

    return NextResponse.json({
      success: true,
      url: uploadedUrl,
      name: finalName,
      sizeBytes: buf.length,
      type: assetType,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to upload file to Firebase' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const token = req.cookies.get('jt_admin_session')?.value;
  const session = verifyAdminSessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { url } = await req.json();
    if (!url || typeof url !== 'string') {
      return NextResponse.json({ error: 'Missing asset URL' }, { status: 400 });
    }

    if (url.startsWith('/api/cms/media/file/')) {
      const docId = url.replace('/api/cms/media/file/', '');
      await rtdbDelete(`${MEDIA_COLLECTION}/${docId}`);
      await rtdbDelete(`${MEDIA_COLLECTION}_index/${docId}`);
    } else if (url.startsWith('/uploads/')) {
      const safeName = path.basename(url);
      const filePath = path.join(process.cwd(), 'public', 'uploads', safeName);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } else {
      return NextResponse.json(
        { error: 'Static codebase files cannot be deleted from runtime.' },
        { status: 400 }
      );
    }

    const db = await getCmsDb();
    appendAuditLog(db, {
      actor: session.email,
      action: 'DELETE',
      section: 'Media Library',
      summary: `Deleted uploaded file "${path.basename(url)}"`,
    });
    await saveCmsDb(db);

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Delete failed' }, { status: 500 });
  }
}
