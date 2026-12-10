'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { usePathname } from 'next/navigation';
import {
  PRODUCTS,
  PROJECTS,
  EXPERTISE_AREAS,
  INDUSTRIES,
  CLIENT_LOGOS,
  COMPANY_TIMELINE,
  CORE_PRINCIPLES,
  TEAM_MEMBERS,
  Product,
  Project,
  ExpertiseArea,
  Industry,
} from '@/lib/data';
import {
  HeroBanner,
  HeroCopy,
  SpotlightCollection,
  StatNumberItem,
  CertificateItem,
  PartnerLogoImage,
  CmsTimelineItem,
  CmsPrincipleItem,
  CmsTeamMember,
  AboutPageCopy,
  SiteSettings,
  AnalyticsEventType,
  CmsClientDirectoryItem,
} from '@/lib/cms-types';
import { initFirebaseBrowserAnalytics, trackFirebaseAnalyticsEvent } from '@/lib/firebase-client';

export interface PublicCmsState {
  products: Product[];
  projects: Project[];
  heroBanners: HeroBanner[];
  heroCopy: HeroCopy;
  spotlightCollections: SpotlightCollection[];
  statNumbers: StatNumberItem[];
  certificates: CertificateItem[];
  partnerLogos: PartnerLogoImage[];
  expertiseAreas: (ExpertiseArea & { showOnHome?: boolean })[];
  industries: Industry[];
  clientDirectory: CmsClientDirectoryItem[];
  timeline: CmsTimelineItem[];
  principles: CmsPrincipleItem[];
  teamMembers: CmsTeamMember[];
  aboutCopy: AboutPageCopy;
  settings: SiteSettings;
}

const DEFAULT_PARTNER_LOGOS: PartnerLogoImage[] = [
  '/hdlogo/l1.png', '/hdlogo/l2.png', '/hdlogo/l3.png', '/hdlogo/l4.png', '/hdlogo/l5.png',
  '/hdlogo/l90.jpeg', '/hdlogo/l6.png', '/hdlogo/l7.png', '/hdlogo/l8.png', '/hdlogo/l9.png',
  '/hdlogo/l10.png', '/hdlogo/l11.jpeg', '/hdlogo/l12.png', '/hdlogo/l13.png', '/hdlogo/l14.png',
  '/hdlogo/l15.png', '/hdlogo/l16.png', '/hdlogo/l17.png', '/hdlogo/l18.png', '/hdlogo/l19.png',
  '/hdlogo/l20.png', '/hdlogo/l21.png', '/hdlogo/l22.png', '/hdlogo/l23.png', '/hdlogo/l24.png',
  '/hdlogo/l25.png', '/hdlogo/l26.png', '/hdlogo/l27.png', '/hdlogo/l28.png', '/hdlogo/l29.png',
].map((src, idx) => ({
  id: `plogo-${idx + 1}`,
  src,
  alt: `Client Partner ${idx + 1}`,
  active: true,
}));

const INITIAL_PUBLIC_STATE: PublicCmsState = {
  products: PRODUCTS,
  projects: PROJECTS,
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
      description: 'Official certification for rigorous quality control across luxury luminaire design.',
      active: true,
    },
    {
      id: 'cert-2',
      image: '/cert2.png',
      title: 'Luxury Illumination & Optical Accreditation',
      issuer: 'Global Architectural & Engineering Council',
      code: 'OPTICAL GRADE A+',
      description: 'Certified excellence in turnkey lighting execution and optical engineering.',
      active: true,
    },
    {
      id: 'cert-3',
      image: '/cert3.png',
      title: 'International Luminaire Compliance Standard',
      issuer: 'Lighting & Optical Sourcing Board',
      code: 'CE / RoHS / IP67',
      description: 'Verified compliance for high-power factor drivers and weatherproof housings.',
      active: true,
    },
  ],
  partnerLogos: DEFAULT_PARTNER_LOGOS,
  expertiseAreas: EXPERTISE_AREAS.map((e, i) => ({ ...e, showOnHome: i < 5 })),
  industries: INDUSTRIES,
  clientDirectory: CLIENT_LOGOS.map((c, idx) => ({ id: `client-${idx + 1}`, ...c, active: true })),
  timeline: COMPANY_TIMELINE.map((t, idx) => ({ id: `tl-${idx + 1}`, ...t })),
  principles: CORE_PRINCIPLES.map((p, idx) => ({ id: `prin-${idx + 1}`, ...p })),
  teamMembers: TEAM_MEMBERS.map((m, idx) => ({ id: `team-${idx + 1}`, ...m, active: true })),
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
    seoKeywords: 'architectural lighting Pakistan, COB downlights Lahore, Jameel Traders',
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
};

function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    let sid = sessionStorage.getItem('jt_visitor_session_id');
    if (!sid) {
      sid = `live-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem('jt_visitor_session_id', sid);
    }
    return sid;
  } catch {
    return 'live-anon';
  }
}

export function trackSiteEvent(payload: {
  type: AnalyticsEventType;
  path?: string;
  targetId?: string;
  targetName?: string;
  category?: string;
  quantity?: number;
}) {
  if (typeof window === 'undefined') return;
  if (window.location.pathname.startsWith('/admin')) return;

  const body = JSON.stringify({
    ...payload,
    path: payload.path || window.location.pathname,
    referrer: document.referrer || undefined,
    sessionId: getOrCreateSessionId(),
  });

  try {
    fetch('/api/cms/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {});

    trackFirebaseAnalyticsEvent(payload.type, {
      page_path: payload.path || window.location.pathname,
      target_id: payload.targetId,
      target_name: payload.targetName,
      category: payload.category,
      quantity: payload.quantity,
    });
  } catch {
    // Ignore tracking network failure
  }
}

interface CmsContextValue {
  cms: PublicCmsState;
  refreshCms: () => Promise<void>;
  trackEvent: typeof trackSiteEvent;
}

const CmsContext = createContext<CmsContextValue>({
  cms: INITIAL_PUBLIC_STATE,
  refreshCms: async () => {},
  trackEvent: trackSiteEvent,
});

export function CmsProvider({ children }: { children: React.ReactNode }) {
  const [cms, setCms] = useState<PublicCmsState>(INITIAL_PUBLIC_STATE);
  const pathname = usePathname();
  const lastTrackedPathRef = useRef<string>('');
  const pageEnteredAtRef = useRef<number>(Date.now());

  const refreshCms = useCallback(async () => {
    try {
      const res = await fetch('/api/cms/public', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setCms((prev) => ({
        ...prev,
        ...data,
        heroBanners: data.heroBanners?.length ? data.heroBanners : prev.heroBanners,
        products: data.products || prev.products,
        projects: data.projects || prev.projects,
      }));
    } catch {
      // Keep default static state on failure
    }
  }, []);

  useEffect(() => {
    if (!pathname?.startsWith('/admin')) {
      initFirebaseBrowserAnalytics();
      refreshCms();
    }
  }, [pathname, refreshCms]);

  // Automatic real-time page_view telemetry on public routes
  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return;
    if (lastTrackedPathRef.current === pathname) return;

    const now = Date.now();
    const elapsedSec = lastTrackedPathRef.current
      ? Math.max(0, Math.min(1800, Math.round((now - pageEnteredAtRef.current) / 1000)))
      : 0;

    lastTrackedPathRef.current = pathname;
    pageEnteredAtRef.current = now;

    fetch('/api/cms/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'page_view',
        path: pathname,
        referrer: typeof document !== 'undefined' ? document.referrer || undefined : undefined,
        sessionId: getOrCreateSessionId(),
        durationSec: elapsedSec,
      }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);

  return (
    <CmsContext.Provider value={{ cms, refreshCms, trackEvent: trackSiteEvent }}>
      {children}
    </CmsContext.Provider>
  );
}

export function useCms() {
  return useContext(CmsContext);
}

