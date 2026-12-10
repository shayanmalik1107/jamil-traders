import { NextResponse } from 'next/server';
import { getCmsDb } from '@/lib/cms-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const db = await getCmsDb({ allowShortCache: true });

  return NextResponse.json({
    lastUpdatedAt: db.lastUpdatedAt,
    products: db.products.filter((p) => p.status === 'published'),
    projects: db.projects.filter((p) => p.status === 'published'),
    heroBanners: db.heroBanners
      .filter((b) => b.active)
      .sort((a, b) => a.order - b.order),
    heroCopy: db.heroCopy,
    spotlightCollections: db.spotlightCollections.filter((c) => c.active),
    statNumbers: db.statNumbers,
    certificates: db.certificates.filter((c) => c.active),
    partnerLogos: db.partnerLogos.filter((l) => l.active),
    expertiseAreas: db.expertiseAreas.filter((e) => e.active),
    industries: db.industries.filter((i) => i.active),
    clientDirectory: db.clientDirectory.filter((c) => c.active),
    timeline: db.timeline,
    principles: db.principles,
    teamMembers: db.teamMembers.filter((m) => m.active),
    aboutCopy: db.aboutCopy,
    settings: db.settings,
  });
}
