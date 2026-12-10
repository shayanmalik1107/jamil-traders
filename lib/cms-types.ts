import {
  Product,
  Project,
  ExpertiseArea,
  Industry,
} from '@/lib/data';

export interface CmsProduct extends Product {
  status: 'published' | 'draft';
  featured: boolean;
  sku: string;
  unitPricePkr?: number;
  stockStatus: 'in_stock' | 'made_to_order' | 'low_stock' | 'out_of_stock';
  viewsCount: number;
  listAddsCount: number;
  quotedUnitsCount: number;
  updatedAt: string;
}

export interface CmsProject extends Project {
  status: 'published' | 'draft';
  featuredOnHome: boolean;
  viewsCount: number;
  updatedAt: string;
}

export interface HeroBanner {
  id: string;
  src: string;
  desktopSrc?: string;
  title: string;
  subtitle: string;
  tag: string;
  alt: string;
  active: boolean;
  order: number;
}

export interface HeroCapability {
  id: string;
  tag: string;
  title: string;
  href: string;
}

export interface HeroCopy {
  eyebrowPill: string;
  eyebrowLeft: string;
  eyebrowRight: string;
  headlineLine1: string;
  headlineItalic: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  loaderTitle: string;
  loaderSubtitle: string;
  capabilities: HeroCapability[];
}

export interface SpotlightCollection {
  id: string;
  tag: string;
  title: string;
  description: string;
  image: string;
  href: string;
  active: boolean;
}

export interface StatNumberItem {
  id: string;
  value: string;
  label: string;
}

export interface CertificateItem {
  id: string;
  image: string;
  title: string;
  issuer: string;
  code: string;
  description: string;
  active: boolean;
}

export interface PartnerLogoImage {
  id: string;
  src: string;
  alt: string;
  active: boolean;
}

export interface CmsExpertiseArea extends ExpertiseArea {
  active: boolean;
  showOnHome: boolean;
}

export interface CmsIndustry extends Industry {
  active: boolean;
}

export interface CmsClientDirectoryItem {
  id: string;
  name: string;
  category: string;
  location?: string;
  highlight?: string;
  active: boolean;
}

export interface CmsTimelineItem {
  id: string;
  year: string;
  title: string;
  description: string;
}

export interface CmsPrincipleItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
}

export interface CmsTeamMember {
  id: string;
  name: string;
  role: string;
  experience: string;
  image: string;
  active: boolean;
}

export interface AboutPageCopy {
  heroEyebrowPill: string;
  heroEyebrowText: string;
  heroTitleLine1: string;
  heroTitleItalic: string;
  heroSubtitle: string;
  ceoHeading: string;
  ceoQuote1: string;
  ceoQuote2: string;
  ceoName: string;
  ceoTitle: string;
  ceoImage: string;
  missionHeadlineLine1: string;
  missionHeadlineItalic: string;
  missionDescription: string;
}

export interface NavLinkItem {
  id: string;
  label: string;
  href: string;
  tier: 1 | 2;
  active: boolean;
}

export interface SiteSettings {
  brandName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  address: string;
  googleMapsUrl: string;
  phone: string;
  whatsappNumber: string;
  whatsappDefaultMessage: string;
  email: string;
  notificationEmail: string;
  instagramUrl: string;
  linkedinUrl: string;
  facebookUrl: string;
  showFloatingWhatsapp: boolean;
  showLightStudioNav: boolean;
  headerCtaLabel: string;
  headerCtaHref: string;
  footerCtaHeadline: string;
  footerBrandDescription: string;
  footerBadgeText: string;
  copyrightText: string;
  maintenanceMode: boolean;
  analyticsTrackingEnabled: boolean;
  navLinks: NavLinkItem[];
}

export type InquiryStatus = 'new' | 'in_review' | 'contacted' | 'site_visit' | 'quoted' | 'won' | 'archived';
export type LeadPriority = 'high' | 'medium' | 'low';

export interface ContactInquiryRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  projectType: string;
  location: string;
  description: string;
  attachmentName?: string;
  attachmentSizeBytes?: number;
  status: InquiryStatus;
  priority: LeadPriority;
  estimatedValuePkr?: number;
  assignedTo?: string;
  emailSent: boolean;
  source: string;
  adminNotes: string;
}

export interface QuoteItemRecord {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unitPricePkr?: number;
  specs?: {
    wattage?: string;
    colorTemp?: string;
    beamAngle?: string;
    cri?: string;
  };
}

export interface QuoteRequestRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  projectLocation: string;
  projectNotes: string;
  items: QuoteItemRecord[];
  totalUnits: number;
  status: InquiryStatus;
  priority: LeadPriority;
  estimatedValuePkr?: number;
  assignedTo?: string;
  emailSent: boolean;
  adminNotes: string;
}

export type AnalyticsEventType =
  | 'page_view'
  | 'product_view'
  | 'project_view'
  | 'add_to_list'
  | 'remove_from_list'
  | 'whatsapp_click'
  | 'quote_submit'
  | 'contact_submit'
  | 'filter_select'
  | 'video_play'
  | 'external_click';

export interface AnalyticsEvent {
  id: string;
  timestamp: string;
  type: AnalyticsEventType;
  path: string;
  referrer?: string;
  targetId?: string;
  targetName?: string;
  category?: string;
  quantity?: number;
  device: 'Desktop' | 'Mobile' | 'Tablet';
  browser: string;
  os: string;
  city: string;
  country: string;
  source: 'Organic Search' | 'Direct' | 'Instagram' | 'WhatsApp' | 'Google Maps' | 'Referral';
  sessionId: string;
  durationSec?: number;
  isSeed?: boolean;
}

export interface DailyAnalyticsSnapshot {
  date: string; // YYYY-MM-DD
  visitors: number;
  pageViews: number;
  sessions: number;
  avgDurationSec: number;
  bounceRate: number;
  productViews: number;
  projectViews: number;
  listAdditions: number;
  whatsappClicks: number;
  inquiries: number;
  quotes: number;
  quotedUnits: number;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'STATUS_CHANGE' | 'UPLOAD' | 'SETTINGS' | 'LOGIN' | 'EXPORT' | 'RESET';
  section: string;
  summary: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'Super Admin' | 'Content Manager' | 'Sales Engineer';
  passwordHash: string;
  lastLoginAt?: string;
}

export interface CmsDatabase {
  version: number;
  lastUpdatedAt: string;
  products: CmsProduct[];
  projects: CmsProject[];
  heroBanners: HeroBanner[];
  heroCopy: HeroCopy;
  spotlightCollections: SpotlightCollection[];
  statNumbers: StatNumberItem[];
  certificates: CertificateItem[];
  partnerLogos: PartnerLogoImage[];
  expertiseAreas: CmsExpertiseArea[];
  industries: CmsIndustry[];
  clientDirectory: CmsClientDirectoryItem[];
  timeline: CmsTimelineItem[];
  principles: CmsPrincipleItem[];
  teamMembers: CmsTeamMember[];
  aboutCopy: AboutPageCopy;
  settings: SiteSettings;
  inquiries: ContactInquiryRecord[];
  quotes: QuoteRequestRecord[];
  dailyAnalytics: DailyAnalyticsSnapshot[];
  analyticsEvents: AnalyticsEvent[];
  auditLogs: AuditLogEntry[];
  adminUsers: AdminUser[];
}

