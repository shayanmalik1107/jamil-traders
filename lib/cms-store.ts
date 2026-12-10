import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  PRODUCTS,
  PROJECTS,
  EXPERTISE_AREAS,
  INDUSTRIES,
  CLIENT_LOGOS,
  COMPANY_TIMELINE,
  CORE_PRINCIPLES,
  TEAM_MEMBERS,
} from '@/lib/data';
import {
  CmsDatabase,
  CmsProduct,
  CmsProject,
  AnalyticsEvent,
  ContactInquiryRecord,
  QuoteRequestRecord,
  AuditLogEntry,
  DailyAnalyticsSnapshot,
} from '@/lib/cms-types';
import { FIREBASE_CONFIG, rtdbGet, rtdbSet } from '@/lib/firebase-config';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'cms-db.json');
const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || 'jt-architectural-cms-secret-2026-solid';
const RTDB_CMS_NODE = 'jamil_traders_cms';
export const MEDIA_COLLECTION = 'jamil_traders_media';

let memoryCache: CmsDatabase | null = null;
let lastCloudFetchMs = 0;
const PUBLIC_CACHE_TTL_MS = 2000;

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(`jt_salt_${password}`).digest('hex');
}

export function createAdminSessionToken(email: string, role: string): string {
  const payload = JSON.stringify({
    email,
    role,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  });
  const b64 = Buffer.from(payload).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(b64).digest('base64url');
  return `${b64}.${sig}`;
}

export function verifyAdminSessionToken(token?: string | null): { email: string; role: string } | null {
  if (!token || !token.includes('.')) return null;
  const [b64, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(b64).digest('base64url');
  if (sig !== expected) return null;
  try {
    const parsed = JSON.parse(Buffer.from(b64, 'base64url').toString('utf8'));
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return { email: parsed.email, role: parsed.role };
  } catch {
    return null;
  }
}

function formatDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function toArray<T>(val: any, fallback: T[] = []): T[] {
  if (Array.isArray(val)) return val.filter((v) => v !== null && v !== undefined);
  if (val && typeof val === 'object') {
    return (Object.values(val) as T[]).filter((v) => v !== null && v !== undefined);
  }
  return fallback;
}

/**
 * Normalizes a CmsDatabase object read from Firebase Realtime Database,
 * restoring empty arrays `[]` that Firebase RTDB omits when storing JSON.
 */
function normalizeRtdbDatabase(raw: any): CmsDatabase {
  const fallback = buildDefaultDatabase();

  const products = toArray<CmsProduct>(raw.products, fallback.products).map((p) => ({
    ...p,
    gallery: toArray<string>(p.gallery, []),
    shapeImages: toArray<string>(p.shapeImages, []),
    applications: toArray<string>(p.applications, []),
    specs: p.specs || ({} as CmsProduct['specs']),
    viewsCount: p.viewsCount || 0,
    listAddsCount: p.listAddsCount || 0,
    quotedUnitsCount: p.quotedUnitsCount || 0,
    unitPricePkr: p.unitPricePkr || 0,
  }));

  const projects = toArray<CmsProject>(raw.projects, fallback.projects).map((pr) => ({
    ...pr,
    luminairesUsed: toArray<string>(pr.luminairesUsed, []),
    gallery: toArray<string>(pr.gallery, []),
    viewsCount: pr.viewsCount || 0,
  }));

  const expertiseAreas = toArray(raw.expertiseAreas, fallback.expertiseAreas).map((e: any) => ({
    ...e,
    keyFeatures: toArray<string>(e.keyFeatures, []),
  }));

  const industries = toArray(raw.industries, fallback.industries).map((ind: any) => ({
    ...ind,
    recommendedProducts: toArray<string>(ind.recommendedProducts, []),
  }));

  const quotes = toArray<QuoteRequestRecord>(raw.quotes, []).map((q) => ({
    ...q,
    items: toArray(q.items, []),
  }));

  const heroCopy = raw.heroCopy
    ? {
        ...fallback.heroCopy,
        ...raw.heroCopy,
        capabilities: toArray(raw.heroCopy.capabilities, fallback.heroCopy.capabilities),
      }
    : fallback.heroCopy;

  const settings = raw.settings
    ? {
        ...fallback.settings,
        ...raw.settings,
        navLinks: toArray(raw.settings.navLinks, fallback.settings.navLinks),
      }
    : fallback.settings;

  const daily = toArray<DailyAnalyticsSnapshot>(raw.dailyAnalytics, fallback.dailyAnalytics);

  return {
    version: raw.version ?? 1,
    lastUpdatedAt: raw.lastUpdatedAt ?? fallback.lastUpdatedAt,
    products,
    projects,
    heroBanners: toArray(raw.heroBanners, fallback.heroBanners),
    heroCopy,
    spotlightCollections: toArray(raw.spotlightCollections, fallback.spotlightCollections),
    statNumbers: toArray(raw.statNumbers, fallback.statNumbers),
    certificates: toArray(raw.certificates, fallback.certificates),
    partnerLogos: toArray(raw.partnerLogos, fallback.partnerLogos),
    expertiseAreas,
    industries,
    clientDirectory: toArray(raw.clientDirectory, fallback.clientDirectory),
    timeline: toArray(raw.timeline, fallback.timeline),
    principles: toArray(raw.principles, fallback.principles),
    teamMembers: toArray(raw.teamMembers, fallback.teamMembers),
    aboutCopy: raw.aboutCopy ? { ...fallback.aboutCopy, ...raw.aboutCopy } : fallback.aboutCopy,
    settings,
    inquiries: toArray<ContactInquiryRecord>(raw.inquiries, []),
    quotes,
    dailyAnalytics: daily.length > 0 ? daily : fallback.dailyAnalytics,
    analyticsEvents: toArray<AnalyticsEvent>(raw.analyticsEvents, []),
    auditLogs: toArray<AuditLogEntry>(raw.auditLogs, fallback.auditLogs),
    adminUsers: toArray(raw.adminUsers, fallback.adminUsers),
  };
}

export function createEmptyDailySnapshot(dateKey: string): DailyAnalyticsSnapshot {
  return {
    date: dateKey,
    visitors: 0,
    sessions: 0,
    pageViews: 0,
    avgDurationSec: 0,
    bounceRate: 0,
    productViews: 0,
    projectViews: 0,
    listAdditions: 0,
    whatsappClicks: 0,
    inquiries: 0,
    quotes: 0,
    quotedUnits: 0,
  };
}

export function buildDefaultDatabase(): CmsDatabase {
  const now = new Date();
  const nowIso = now.toISOString();
  const todayKey = formatDateKey(now);

  const products: CmsProduct[] = PRODUCTS.map((p, idx) => ({
    ...p,
    status: 'published',
    featured: idx < 6,
    sku: `JT-${p.categorySlug.slice(0, 3).toUpperCase()}-${String(101 + idx)}`,
    unitPricePkr: 0,
    stockStatus: 'in_stock',
    viewsCount: 0,
    listAddsCount: 0,
    quotedUnitsCount: 0,
    updatedAt: nowIso,
  }));

  const projects: CmsProject[] = PROJECTS.map((proj, idx) => ({
    ...proj,
    status: 'published',
    featuredOnHome: idx < 6,
    viewsCount: 0,
    updatedAt: nowIso,
  }));

  const partnerLogoSrcs = [
    '/hdlogo/l1.png', '/hdlogo/l2.png', '/hdlogo/l3.png', '/hdlogo/l4.png', '/hdlogo/l5.png',
    '/hdlogo/l90.jpeg', '/hdlogo/l6.png', '/hdlogo/l7.png', '/hdlogo/l8.png', '/hdlogo/l9.png',
    '/hdlogo/l10.png', '/hdlogo/l11.jpeg', '/hdlogo/l12.png', '/hdlogo/l13.png', '/hdlogo/l14.png',
    '/hdlogo/l15.png', '/hdlogo/l16.png', '/hdlogo/l17.png', '/hdlogo/l18.png', '/hdlogo/l19.png',
    '/hdlogo/l20.png', '/hdlogo/l21.png', '/hdlogo/l22.png', '/hdlogo/l23.png', '/hdlogo/l24.png',
    '/hdlogo/l25.png', '/hdlogo/l26.png', '/hdlogo/l27.png', '/hdlogo/l28.png', '/hdlogo/l29.png',
  ];

  return {
    version: 1,
    lastUpdatedAt: nowIso,
    products,
    projects,
    heroBanners: [
      {
        id: 'banner-1',
        src: '/hdlogo/bannerop1.webp?v=3',
        title: 'Linear Lighting Architecture',
        subtitle: 'Geometric Suspended Luminaire Profiles',
        tag: 'AUDITORIUM & HALLS',
        alt: 'Jamil Traders Linear Lighting Architecture',
        active: true,
        order: 1,
      },
      {
        id: 'banner-2',
        src: '/hdlogo/bannerop2.webp?v=3',
        title: 'Warm Ambient Illumination',
        subtitle: 'Dual-Emission Architectural Wall Sconces',
        tag: 'TRAVERTINE GALLERY',
        alt: 'Jamil Traders Ambient Wall Sconces',
        active: true,
        order: 2,
      },
      {
        id: 'banner-3',
        src: '/hdlogo/bannerop3.webp?v=3',
        title: 'Architectural Colonnade',
        subtitle: 'Rhythmic Recessed Beams & Accent Optics',
        tag: 'OUTDOOR & PERGOLA',
        alt: 'Jamil Traders Architectural Colonnade Lighting',
        active: true,
        order: 3,
      },
      {
        id: 'banner-4',
        src: '/hdlogo/bannerop4.webp?v=3',
        title: 'Luxury Living Atmosphere',
        subtitle: 'Seamless Concealed Cove & Spotlights',
        tag: 'RESIDENTIAL SUITE',
        alt: 'Jamil Traders Luxury Living Illumination',
        active: true,
        order: 4,
      },
    ],
    heroCopy: {
      eyebrowPill: 'EST. 2002',
      eyebrowLeft: 'BESPOKE LIGHTING',
      eyebrowRight: 'ARCHITECTURAL LUMINAIRES',
      headlineLine1: 'Light That',
      headlineItalic: 'Transforms.',
      description: 'We engineer bespoke lighting systems that blend optics, beauty and purpose — bringing spaces to life.',
      ctaLabel: 'EXPLORE LUMINAIRES',
      ctaHref: '#projects',
      loaderTitle: 'JAMIL TRADERS',
      loaderSubtitle: 'BRIGHTEN YOUR LIFE',
      capabilities: [
        { id: 'cap-1', tag: '01 • LUMINAIRES', title: 'Bespoke Light Design', href: '#expertise' },
        { id: 'cap-2', tag: '02 • OPTICS', title: 'World-Class Fixtures', href: '#products' },
        { id: 'cap-3', tag: '03 • SOLUTIONS', title: 'Turnkey Illumination', href: '#projects' },
      ],
    },
    spotlightCollections: [
      {
        id: 'col-1',
        tag: 'COLLECTION 01',
        title: 'ARCHITECTURAL LIGHTING',
        description: 'Precision optical downlights, anti-glare spots, and wall washers.',
        image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80',
        href: '/products?category=architectural',
        active: true,
      },
      {
        id: 'col-2',
        tag: 'COLLECTION 02',
        title: 'INTERIOR LIGHTING',
        description: 'Low-voltage 48V magnetic tracks, linear coves & luxury pendants.',
        image: 'https://images.unsplash.com/photo-1540932239986-30128078f3c5?auto=format&fit=crop&w=800&q=80',
        href: '/products?category=interior',
        active: true,
      },
      {
        id: 'col-3',
        tag: 'COLLECTION 03',
        title: 'OUTDOOR LIGHTING',
        description: 'IP67 exterior facade grazers, path bollards & underwater projectors.',
        image: 'https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=800&q=80',
        href: '/products?category=outdoor',
        active: true,
      },
    ],
    statNumbers: [
      { id: 'stat-1', value: '20+ YEARS', label: 'Lighting expertise since 2002' },
      { id: 'stat-2', value: 'MULTIPLE CITIES', label: 'Projects across Pakistan' },
      { id: 'stat-3', value: 'MULTIPLE SECTORS', label: 'From residences to institutions' },
    ],
    certificates: [
      {
        id: 'cert-1',
        image: '/cert1.png',
        title: 'ISO 9001:2015 Lighting Quality Management',
        issuer: 'International Organization for Standardization',
        code: 'ISO 9001:2015',
        description: 'Official certification for rigorous quality control across luxury luminaire design and architectural lighting trading operations.',
        active: true,
      },
      {
        id: 'cert-2',
        image: '/cert2.png',
        title: 'Luxury Illumination & Optical Accreditation',
        issuer: 'Global Architectural & Engineering Council',
        code: 'OPTICAL GRADE A+',
        description: 'Certified excellence in turnkey lighting execution, optical engineering, and luminaire integration.',
        active: true,
      },
      {
        id: 'cert-3',
        image: '/cert3.png',
        title: 'International Luminaire Compliance Standard',
        issuer: 'Lighting & Optical Sourcing Board',
        code: 'CE / RoHS / IP67',
        description: 'Verified compliance for high-power factor drivers, Bridgelux/CREE/OSRAM LED engines, and weatherproof housings.',
        active: true,
      },
    ],
    partnerLogos: partnerLogoSrcs.map((src, idx) => ({
      id: `plogo-${idx + 1}`,
      src,
      alt: `Client Partner ${idx + 1}`,
      active: true,
    })),
    expertiseAreas: EXPERTISE_AREAS.map((area, idx) => ({
      ...area,
      active: true,
      showOnHome: idx < 5,
    })),
    industries: INDUSTRIES.map((ind) => ({
      ...ind,
      active: true,
    })),
    clientDirectory: CLIENT_LOGOS.map((c, idx) => ({
      id: `client-${idx + 1}`,
      ...c,
      active: true,
    })),
    timeline: COMPANY_TIMELINE.map((t, idx) => ({
      id: `tl-${idx + 1}`,
      ...t,
    })),
    principles: CORE_PRINCIPLES.map((p, idx) => ({
      id: `prin-${idx + 1}`,
      ...p,
    })),
    teamMembers: TEAM_MEMBERS.map((m, idx) => ({
      id: `team-${idx + 1}`,
      ...m,
      active: true,
    })),
    aboutCopy: {
      heroEyebrowPill: 'COMPANY STORY',
      heroEyebrowText: 'ESTABLISHED 2002',
      heroTitleLine1: 'More Than What',
      heroTitleItalic: 'We Illuminate.',
      heroSubtitle: 'Over two decades of defining atmosphere, sculpting architectural form, and delivering optical perfection for Pakistan’s finest spaces.',
      ceoHeading: 'The Vision Behind the Light.',
      ceoQuote1: 'When we established Jameel Traders in 2002, light in local architecture was often treated as an afterthought — a simple functional necessity. We set out to change that narrative.',
      ceoQuote2: 'Over the past 24 years, our team has partnered with leading architects, engineers, and property owners across Pakistan to demonstrate that light defines the true soul of architecture. Every fixture we select and install carries our unwavering commitment to optical excellence and aesthetic longevity.',
      ceoName: 'Malik Abdul Jamil',
      ceoTitle: 'Chief Executive Officer, Jameel Traders',
      ceoImage: '/ceo.png',
      missionHeadlineLine1: 'We don’t start with a fixture.',
      missionHeadlineItalic: 'We start with the space.',
      missionDescription: 'Before choosing a single luminaire, we analyze human behavior, spatial proportions, structural materials, and natural daylight transition. The fixture is merely the instrument; atmosphere is our true deliverable.',
    },
    settings: {
      brandName: 'Jameel Traders',
      tagline: 'Spaces That Inspire™',
      logoUrl: '/logojamiltraders.png',
      faviconUrl: '/JMTS.svg',
      seoTitle: 'Jameel Traders — Spaces That Inspire | Architectural Lighting & Illumination',
      seoDescription: 'Pioneering architectural lighting, commercial luminaires, and turnkey electrical illumination across Pakistan since 2002.',
      seoKeywords: 'architectural lighting Pakistan, COB downlights Lahore, facade wall washers, commercial luminaires, Jameel Traders, turnkey lighting',
      address: 'Green Studio 90C, Second Floor, DHA Phase 8, Commercial Broadway, Lahore, Pakistan',
      googleMapsUrl: 'https://maps.app.goo.gl/fwLD5MpNtoAPvoND7?g_st=aw',
      phone: '03334207691',
      whatsappNumber: '923334207691',
      whatsappDefaultMessage: 'Hello Jameel Traders, I would like to inquire about your lighting products.',
      email: 'jamiltraders1972@gmail.com',
      notificationEmail: 'jamiltraders1972@gmail.com',
      instagramUrl: 'https://www.instagram.com/jamiltraderssince2002?stkn=MXV1cHBreXI3NnUzag%3D%3D&utm_source=ig_contact_invite',
      linkedinUrl: '#',
      facebookUrl: '#',
      showFloatingWhatsapp: true,
      showLightStudioNav: false,
      headerCtaLabel: 'START A PROJECT',
      headerCtaHref: '/contact',
      footerCtaHeadline: 'Ready to transform your space with light?',
      footerBrandDescription: 'We design, supply and deliver lighting experiences that transform how spaces are seen, felt, and remembered. Premier architectural & commercial luminaires across Pakistan.',
      footerBadgeText: 'OVER 2 DECADES OF ILLUMINATION EXCELLENCE',
      copyrightText: `© ${new Date().getFullYear()} Jameel Traders. All rights reserved.`,
      maintenanceMode: false,
      analyticsTrackingEnabled: true,
      navLinks: [
        { id: 'nav-1', label: 'HOME', href: '/', tier: 1, active: true },
        { id: 'nav-2', label: 'PROJECTS', href: '/projects', tier: 1, active: true },
        { id: 'nav-3', label: 'PRODUCTS', href: '/products', tier: 1, active: true },
        { id: 'nav-4', label: 'EXPERTISE', href: '/expertise', tier: 1, active: true },
        { id: 'nav-5', label: 'ABOUT', href: '/about', tier: 1, active: true },
        { id: 'nav-6', label: 'INDUSTRIES', href: '/industries', tier: 2, active: true },
        { id: 'nav-7', label: 'LIGHT STUDIO', href: '/light-studio', tier: 2, active: false },
        { id: 'nav-8', label: 'CONTACT', href: '/contact', tier: 2, active: true },
      ],
    },
    inquiries: [],
    quotes: [],
    dailyAnalytics: [createEmptyDailySnapshot(todayKey)],
    analyticsEvents: [],
    auditLogs: [
      {
        id: 'aud-101',
        timestamp: nowIso,
        actor: 'System',
        action: 'SETTINGS',
        section: 'Firebase Realtime DB',
        summary: 'Connected Jameel Traders CMS to live Firebase Realtime Database (jamil-traders).',
      },
    ],
    adminUsers: [
      {
        id: 'usr-1',
        name: 'Malik Abdul Jamil',
        email: 'admin@jameeltraders.com',
        role: 'Super Admin',
        passwordHash: hashPassword('admin123'),
        lastLoginAt: nowIso,
      },
      {
        id: 'usr-2',
        name: 'Engr. Haris Jamil',
        email: 'haris@jameeltraders.com',
        role: 'Sales Engineer',
        passwordHash: hashPassword('haris2026'),
      },
    ],
  };
}

function readLocalDiskDb(): CmsDatabase | null {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      return JSON.parse(raw) as CmsDatabase;
    }
  } catch {
    // Ignore local read error
  }
  return null;
}

function writeLocalDiskDb(db: CmsDatabase) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${DB_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmpPath, DB_PATH);
  } catch {
    // Ignore on read-only serverless filesystems (e.g. Vercel)
  }
}

export function getStorageModeSummary() {
  return {
    mode: 'firebase' as const,
    connected: true,
    projectId: FIREBASE_CONFIG.projectId,
    databaseURL: FIREBASE_CONFIG.databaseURL,
    measurementId: FIREBASE_CONFIG.measurementId,
    source: 'realtime_db',
  };
}

export async function getCmsDb(options?: { allowShortCache?: boolean }): Promise<CmsDatabase> {
  if (
    options?.allowShortCache &&
    memoryCache &&
    Date.now() - lastCloudFetchMs < PUBLIC_CACHE_TTL_MS
  ) {
    return memoryCache;
  }

  try {
    const rawRemote = await rtdbGet<any>(RTDB_CMS_NODE);
    if (rawRemote && (rawRemote.products || rawRemote.version)) {
      const normalized = normalizeRtdbDatabase(rawRemote);
      memoryCache = normalized;
      lastCloudFetchMs = Date.now();
      return normalized;
    }

    // First time initializing Firebase Realtime DB: seed clean catalogue (all counters 0)
    const initialDb = readLocalDiskDb() || buildDefaultDatabase();
    await rtdbSet(RTDB_CMS_NODE, JSON.parse(JSON.stringify(initialDb)));
    memoryCache = initialDb;
    lastCloudFetchMs = Date.now();
    return initialDb;
  } catch (err) {
    console.error('Firebase RTDB read warning, falling back to cache/local:', err);
    if (memoryCache) return memoryCache;
    const diskDb = readLocalDiskDb();
    if (diskDb) {
      memoryCache = diskDb;
      return diskDb;
    }
    const seeded = buildDefaultDatabase();
    writeLocalDiskDb(seeded);
    return seeded;
  }
}

export async function saveCmsDb(db: CmsDatabase): Promise<CmsDatabase> {
  db.lastUpdatedAt = new Date().toISOString();
  if (db.analyticsEvents.length > 500) {
    db.analyticsEvents = db.analyticsEvents.slice(0, 500);
  }
  if (db.dailyAnalytics.length > 365) {
    db.dailyAnalytics = db.dailyAnalytics.slice(-365);
  }
  if (db.auditLogs.length > 250) {
    db.auditLogs = db.auditLogs.slice(0, 250);
  }

  const clean = JSON.parse(JSON.stringify(db)) as CmsDatabase;
  memoryCache = clean;
  lastCloudFetchMs = Date.now();

  await rtdbSet(RTDB_CMS_NODE, clean);
  writeLocalDiskDb(clean);
  return clean;
}

export function appendAuditLog(
  db: CmsDatabase,
  entry: Omit<AuditLogEntry, 'id' | 'timestamp'>
) {
  db.auditLogs.unshift({
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  });
  if (db.auditLogs.length > 250) {
    db.auditLogs = db.auditLogs.slice(0, 250);
  }
}

export async function recordAnalyticsEvent(
  eventInput: Omit<AnalyticsEvent, 'id' | 'timestamp'>
): Promise<AnalyticsEvent> {
  const db = await getCmsDb();
  const now = new Date();
  const todayKey = formatDateKey(now);

  const newEvent: AnalyticsEvent = {
    ...eventInput,
    id: `evt-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    timestamp: now.toISOString(),
    isSeed: false,
  };

  db.analyticsEvents.unshift(newEvent);
  if (db.analyticsEvents.length > 500) {
    db.analyticsEvents = db.analyticsEvents.slice(0, 500);
  }

  let todaySnap = db.dailyAnalytics.find((d) => d.date === todayKey);
  if (!todaySnap) {
    todaySnap = createEmptyDailySnapshot(todayKey);
    db.dailyAnalytics.push(todaySnap);
  }

  if (newEvent.type === 'page_view') {
    todaySnap.pageViews += 1;
  } else if (newEvent.type === 'product_view') {
    todaySnap.productViews += 1;
    if (newEvent.targetId) {
      const prod = db.products.find((p) => p.id === newEvent.targetId);
      if (prod) prod.viewsCount = (prod.viewsCount || 0) + 1;
    }
  } else if (newEvent.type === 'project_view') {
    todaySnap.projectViews += 1;
    if (newEvent.targetId) {
      const proj = db.projects.find((p) => p.id === newEvent.targetId);
      if (proj) proj.viewsCount = (proj.viewsCount || 0) + 1;
    }
  } else if (newEvent.type === 'add_to_list') {
    todaySnap.listAdditions += newEvent.quantity || 1;
    if (newEvent.targetId) {
      const prod = db.products.find((p) => p.id === newEvent.targetId);
      if (prod) prod.listAddsCount = (prod.listAddsCount || 0) + (newEvent.quantity || 1);
    }
  } else if (newEvent.type === 'whatsapp_click') {
    todaySnap.whatsappClicks += 1;
  } else if (newEvent.type === 'contact_submit') {
    todaySnap.inquiries += 1;
  } else if (newEvent.type === 'quote_submit') {
    todaySnap.quotes += 1;
    todaySnap.quotedUnits += newEvent.quantity || 0;
  }

  const todaysEvents = db.analyticsEvents.filter((e) => e.timestamp.slice(0, 10) === todayKey);
  const bySession = new Map<string, AnalyticsEvent[]>();
  for (const ev of todaysEvents) {
    const list = bySession.get(ev.sessionId) || [];
    list.push(ev);
    bySession.set(ev.sessionId, list);
  }

  const totalSessions = bySession.size;
  let bouncedSessions = 0;
  let totalDurationSec = 0;

  bySession.forEach((evs) => {
    if (evs.length === 1 && evs[0].type === 'page_view') {
      bouncedSessions += 1;
    }
    const times = evs.map((e) => new Date(e.timestamp).getTime());
    const spanSec = Math.max(0, Math.round((Math.max(...times) - Math.min(...times)) / 1000));
    const reportedDur = evs.reduce((sum, e) => sum + (e.durationSec || 0), 0);
    totalDurationSec += Math.max(spanSec, reportedDur);
  });

  todaySnap.visitors = totalSessions;
  todaySnap.sessions = totalSessions;
  todaySnap.bounceRate =
    totalSessions > 0 ? Number(((bouncedSessions / totalSessions) * 100).toFixed(1)) : 0;
  todaySnap.avgDurationSec =
    totalSessions > 0 ? Math.round(totalDurationSec / totalSessions) : 0;

  await saveCmsDb(db);
  return newEvent;
}

export async function recordContactInquiryInCms(params: {
  name: string;
  company?: string;
  email: string;
  phone: string;
  projectType: string;
  location?: string;
  description?: string;
  attachmentName?: string;
  attachmentSizeBytes?: number;
  emailSent: boolean;
}): Promise<ContactInquiryRecord> {
  const db = await getCmsDb();
  const nowIso = new Date().toISOString();
  const nextNum = 1001 + db.inquiries.length;
  const record: ContactInquiryRecord = {
    id: `INQ-${nextNum}`,
    createdAt: nowIso,
    updatedAt: nowIso,
    name: params.name,
    company: params.company || '',
    email: params.email,
    phone: params.phone,
    projectType: params.projectType || 'General Inquiry',
    location: params.location || '',
    description: params.description || '',
    attachmentName: params.attachmentName,
    attachmentSizeBytes: params.attachmentSizeBytes,
    status: 'new',
    priority: 'high',
    estimatedValuePkr: 0,
    emailSent: params.emailSent,
    source: 'Website Contact Form',
    adminNotes: '',
  };

  db.inquiries.unshift(record);
  const todayKey = nowIso.slice(0, 10);
  let snap = db.dailyAnalytics.find((d) => d.date === todayKey);
  if (!snap) {
    snap = createEmptyDailySnapshot(todayKey);
    db.dailyAnalytics.push(snap);
  }
  snap.inquiries += 1;

  await saveCmsDb(db);
  return record;
}

export async function recordQuoteRequestInCms(params: {
  name: string;
  company?: string;
  email: string;
  phone: string;
  projectLocation?: string;
  projectNotes?: string;
  items: QuoteRequestRecord['items'];
  emailSent: boolean;
}): Promise<QuoteRequestRecord> {
  const db = await getCmsDb();
  const nowIso = new Date().toISOString();
  const nextNum = 1001 + db.quotes.length;
  const totalUnits = params.items.reduce((acc, i) => acc + (i.quantity || 1), 0);

  let estimatedValue = 0;
  const enrichedItems = params.items.map((item) => {
    const prod = db.products.find((p) => p.id === item.id);
    const unitPrice = prod?.unitPricePkr || 0;
    estimatedValue += unitPrice * (item.quantity || 1);
    if (prod) {
      prod.quotedUnitsCount = (prod.quotedUnitsCount || 0) + (item.quantity || 1);
    }
    return {
      ...item,
      unitPricePkr: unitPrice,
    };
  });

  const record: QuoteRequestRecord = {
    id: `QT-${nextNum}`,
    createdAt: nowIso,
    updatedAt: nowIso,
    name: params.name,
    company: params.company || '',
    email: params.email,
    phone: params.phone,
    projectLocation: params.projectLocation || '',
    projectNotes: params.projectNotes || '',
    items: enrichedItems,
    totalUnits,
    status: 'new',
    priority: totalUnits >= 50 ? 'high' : 'medium',
    estimatedValuePkr: estimatedValue,
    emailSent: params.emailSent,
    adminNotes: '',
  };

  db.quotes.unshift(record);
  const todayKey = nowIso.slice(0, 10);
  let snap = db.dailyAnalytics.find((d) => d.date === todayKey);
  if (!snap) {
    snap = createEmptyDailySnapshot(todayKey);
    db.dailyAnalytics.push(snap);
  }
  snap.quotes += 1;
  snap.quotedUnits += totalUnits;

  await saveCmsDb(db);
  return record;
}
