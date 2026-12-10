import { NextRequest, NextResponse } from 'next/server';
import { recordAnalyticsEvent, getCmsDb } from '@/lib/cms-store';
import { AnalyticsEventType } from '@/lib/cms-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function detectDevice(ua: string): 'Desktop' | 'Mobile' | 'Tablet' {
  if (/ipad|tablet|playbook|silk/i.test(ua)) return 'Tablet';
  if (/mobile|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(ua)) return 'Mobile';
  return 'Desktop';
}

function detectBrowser(ua: string): string {
  if (/edg\//i.test(ua)) return 'Edge';
  if (/opr\//i.test(ua) || /opera/i.test(ua)) return 'Opera';
  if (/chrome\//i.test(ua) && !/edg\//i.test(ua)) return 'Chrome';
  if (/safari\//i.test(ua) && !/chrome\//i.test(ua)) return 'Safari';
  if (/firefox\//i.test(ua)) return 'Firefox';
  return 'Browser';
}

function detectOS(ua: string): string {
  if (/windows/i.test(ua)) return 'Windows';
  if (/iphone|ipad|ipod/i.test(ua)) return 'iOS';
  if (/mac os x|macintosh/i.test(ua)) return 'macOS';
  if (/android/i.test(ua)) return 'Android';
  if (/linux/i.test(ua)) return 'Linux';
  return 'Other';
}

function detectSource(referrer?: string): 'Organic Search' | 'Direct' | 'Instagram' | 'WhatsApp' | 'Google Maps' | 'Referral' {
  if (!referrer) return 'Direct';
  const r = referrer.toLowerCase();
  if (r.includes('instagram.com') || r.includes('ig')) return 'Instagram';
  if (r.includes('whatsapp.com') || r.includes('wa.me')) return 'WhatsApp';
  if (r.includes('maps.google') || r.includes('goo.gl/maps')) return 'Google Maps';
  if (r.includes('google.') || r.includes('bing.') || r.includes('duckduckgo.')) return 'Organic Search';
  try {
    const url = new URL(referrer);
    if (url.hostname === 'localhost' || url.hostname.includes('jameel') || url.hostname.includes('jamil')) {
      return 'Direct';
    }
  } catch {
    return 'Direct';
  }
  return 'Referral';
}

export async function POST(req: NextRequest) {
  try {
    const db = await getCmsDb({ allowShortCache: true });
    if (!db.settings.analyticsTrackingEnabled) {
      return NextResponse.json({ tracked: false });
    }

    const body = await req.json();
    const ua = req.headers.get('user-agent') || '';
    const cityHeader =
      req.headers.get('x-vercel-ip-city') ||
      req.headers.get('cf-ipcity') ||
      body.city ||
      'Pakistan';
    const countryHeader =
      req.headers.get('x-vercel-ip-country') ||
      req.headers.get('cf-ipcountry') ||
      'Pakistan';

    const validTypes: AnalyticsEventType[] = [
      'page_view',
      'product_view',
      'project_view',
      'add_to_list',
      'remove_from_list',
      'whatsapp_click',
      'quote_submit',
      'contact_submit',
      'filter_select',
      'video_play',
      'external_click',
    ];

    const eventType: AnalyticsEventType = validTypes.includes(body.type)
      ? body.type
      : 'page_view';

    const recorded = await recordAnalyticsEvent({
      type: eventType,
      path: String(body.path || '/'),
      referrer: body.referrer ? String(body.referrer) : undefined,
      targetId: body.targetId ? String(body.targetId) : undefined,
      targetName: body.targetName ? String(body.targetName) : undefined,
      category: body.category ? String(body.category) : undefined,
      quantity: typeof body.quantity === 'number' ? body.quantity : undefined,
      device: detectDevice(ua),
      browser: detectBrowser(ua),
      os: detectOS(ua),
      city: decodeURIComponent(cityHeader),
      country: countryHeader,
      source: body.source || detectSource(body.referrer),
      sessionId: String(body.sessionId || 'anon'),
      durationSec: typeof body.durationSec === 'number' ? body.durationSec : undefined,
    });

    return NextResponse.json({ tracked: true, id: recorded.id });
  } catch (err: any) {
    return NextResponse.json({ tracked: false, error: err?.message }, { status: 200 });
  }
}
