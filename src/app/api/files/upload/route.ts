import { NextRequest, NextResponse } from 'next/server';
import { parseDocumentBuffer } from '@/lib/documents/parser';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserId, ensureUser } from '@/lib/security/auth';
import fs from 'fs/promises';
import path from 'path';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
    }

    // Limit upload size to 25MB
    const MAX_SIZE = 25 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'File size exceeds maximum limit of 25MB.' }, { status: 413 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Parse document text and structural metadata
    const parsed = await parseDocumentBuffer(buffer, file.name, file.type);

    const fileId = `file_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    let fileUrl = '';

    // If image or asset, save to public/uploads/
    if (parsed.isImage) {
      const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
      await fs.mkdir(uploadsDir, { recursive: true });
      const safeName = `${fileId}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
      await fs.writeFile(path.join(uploadsDir, safeName), buffer);
      fileUrl = `/uploads/${safeName}`;
    }

    // Persist to Prisma MySQL if available
    try {
      const userId = getAuthenticatedUserId(request);
      const user = await ensureUser(userId);
      await prisma.uploadedFile.create({
        data: {
          userId: user.id,
          fileName: file.name,
          fileUrl: fileUrl || `data:${file.type};text`,
          mimeType: file.type || 'application/octet-stream',
          fileSize: file.size,
        },
      });
    } catch (dbErr) {
      console.warn('Prisma UploadedFile record error (non-fatal):', dbErr);
    }

    const filePayload = {
      id: fileId,
      name: parsed.filename,
      size: parsed.sizeBytes,
      type: parsed.mimeType,
      content: parsed.extractedText,
      previewUrl: fileUrl || (parsed.isImage && parsed.base64Data ? `data:${parsed.mimeType};base64,${parsed.base64Data}` : undefined),
      isImage: parsed.isImage,
      base64Data: parsed.base64Data,
      summary: parsed.summary,
    };

    return NextResponse.json({
      success: true,
      file: filePayload,
      document: parsed,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to parse and upload file.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

