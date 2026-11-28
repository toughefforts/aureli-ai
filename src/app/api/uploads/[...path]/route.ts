import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

export const runtime = 'nodejs';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: pathSegments } = await params;
    
    // Strict path traversal prevention: ensure resolved target is within public
    const publicRoot = path.resolve(process.cwd(), 'public');
    const uploadsDir = path.resolve(publicRoot, 'uploads');
    const imagesDir = path.resolve(publicRoot, 'images');

    const safeSegments = pathSegments.filter((p) => !p.includes('..') && !p.includes(':'));
    let resolvedPath = path.resolve(uploadsDir, ...safeSegments);

    // If file does not exist in public/uploads, check public/images or public root
    try {
      await fs.access(resolvedPath);
    } catch {
      const imagePath = path.resolve(imagesDir, ...safeSegments);
      try {
        await fs.access(imagePath);
        resolvedPath = imagePath;
      } catch {
        const rootPath = path.resolve(publicRoot, ...safeSegments);
        try {
          await fs.access(rootPath);
          resolvedPath = rootPath;
        } catch {}
      }
    }

    if (!resolvedPath.startsWith(publicRoot + path.sep)) {
      return new NextResponse('Access denied', { status: 403 });
    }

    const file = await fs.readFile(resolvedPath);
    const ext = path.extname(resolvedPath).toLowerCase();

    const mimeTypes: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
      '.pdf': 'application/pdf',
      '.json': 'application/json',
      '.txt': 'text/plain',
      '.csv': 'text/csv',
    };

    const contentType = mimeTypes[ext] || 'application/octet-stream';
    const isProfileAvatar = resolvedPath.includes(path.join('uploads', 'profiles'));
    const cacheControl = isProfileAvatar
      ? 'public, max-age=60, must-revalidate'
      : 'public, max-age=31536000, immutable';

    const responseHeaders: Record<string, string> = {
      'Content-Type': contentType,
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
    };

    // Prevent script execution inside SVG uploads
    if (ext === '.svg') {
      responseHeaders['Content-Security-Policy'] = "default-src 'none'; style-src 'unsafe-inline'";
    }

    return new NextResponse(file, {
      headers: responseHeaders,
    });
  } catch {
    return new NextResponse('File not found', { status: 404 });
  }
}
