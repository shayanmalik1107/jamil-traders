import { NextRequest, NextResponse } from 'next/server';
import { rtdbGet } from '@/lib/firebase-config';
import { MEDIA_COLLECTION } from '@/lib/cms-store';

export const runtime = 'nodejs';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const data = await rtdbGet<any>(`${MEDIA_COLLECTION}/${id}`);
    if (!data || !data.base64) {
      return new NextResponse('Media asset not found', { status: 404 });
    }

    const buffer = Buffer.from(data.base64, 'base64');
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': data.contentType || 'application/octet-stream',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (err) {
    console.error('Error serving cloud media:', err);
    return new NextResponse('Internal error', { status: 500 });
  }
}
