import fs from 'node:fs';
import { NextResponse } from 'next/server';
import { resolveLocalPublicAsset } from '@/lib/server/storage';

export async function GET(_req, { params }) {
  const { folder, filename } = await params;
  if (!['covers', 'previews'].includes(folder)) {
    return NextResponse.json({ error: 'Asset not found.' }, { status: 404 });
  }
  const filePath = resolveLocalPublicAsset(folder, filename);
  if (!filePath || !fs.existsSync(filePath)) {
    return NextResponse.json({ error: 'Asset not found.' }, { status: 404 });
  }
  const buf = fs.readFileSync(filePath);
  const ext = filePath.split('.').pop()?.toLowerCase();
  const contentType =
    ext === 'png'
      ? 'image/png'
      : ext === 'jpg' || ext === 'jpeg'
      ? 'image/jpeg'
      : ext === 'webp'
      ? 'image/webp'
      : ext === 'svg'
      ? 'image/svg+xml'
      : 'application/octet-stream';
  return new NextResponse(buf, {
    headers: {
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
