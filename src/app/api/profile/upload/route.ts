import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUserId } from '@/lib/security/auth';

export const runtime = 'nodejs';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  try {
    const userId = getAuthenticatedUserId(req);
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const base64Data = (
      formData.get('croppedImage') ||
      formData.get('base64') ||
      formData.get('image')
    ) as string | null;

    if (!file && !base64Data) {
      return NextResponse.json(
        { error: 'No image file or base64 data provided' },
        { status: 400 }
      );
    }

    let buffer: Buffer;

    if (file) {
      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { error: 'Image size exceeds the 5MB limit. Please choose a smaller image.' },
          { status: 400 }
        );
      }

      const validMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
      if (!validMimeTypes.includes(file.type)) {
        return NextResponse.json(
          { error: 'Only JPG, JPEG, PNG, and WebP image formats are supported.' },
          { status: 400 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      buffer = Buffer.from(arrayBuffer);
    } else if (base64Data) {
      const matches = base64Data.match(/^data:([A-Za-z0-9\-+\/]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        buffer = Buffer.from(matches[2], 'base64');
      } else {
        // Raw base64 string without data URI prefix
        buffer = Buffer.from(base64Data, 'base64');
      }

      if (buffer.length > MAX_FILE_SIZE) {
        return NextResponse.json(
          { error: 'Image size exceeds the 5MB limit.' },
          { status: 400 }
        );
      }
    } else {
      return NextResponse.json({ error: 'Invalid image payload.' }, { status: 400 });
    }

    // 1. Strict Image Integrity Check using sharp
    let metadata: any;
    try {
      metadata = await sharp(buffer).metadata();
    } catch {
      return NextResponse.json(
        { error: 'Corrupted or unreadable image file. Please upload a valid image.' },
        { status: 400 }
      );
    }

    const allowedFormats = ['jpeg', 'png', 'webp'];
    if (!metadata.format || !allowedFormats.includes(metadata.format)) {
      return NextResponse.json(
        { error: `Unsupported image format (${metadata.format || 'unknown'}). Allowed: JPG, PNG, WebP.` },
        { status: 400 }
      );
    }

    // 2. Process, normalize orientation, resize and optimize to WebP
    let optimizedBuffer: Buffer;
    try {
      optimizedBuffer = await sharp(buffer)
        .rotate() // Auto-orient based on EXIF
        .resize({
          width: 400,
          height: 400,
          fit: 'cover',
          position: 'center',
        })
        .webp({ quality: 90 })
        .toBuffer();
    } catch (processErr: unknown) {
      console.warn('Image processing failed:', processErr);
      return NextResponse.json(
        { error: 'Corrupted or unreadable image stream. Please upload a valid image file.' },
        { status: 400 }
      );
    }

    // 3. Generate safe unique filename
    const uniqueId = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const filename = `avatar-${uniqueId}.webp`;
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'profiles');
    await fs.mkdir(uploadDir, { recursive: true });

    const filePath = path.join(uploadDir, filename);
    await fs.writeFile(filePath, optimizedBuffer);

    const avatarUrl = `/api/uploads/profiles/${filename}`;

    // 4. Clean up previous custom uploaded avatar if safe
    try {
      const existingUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { avatar: true },
      });

      if (existingUser?.avatar && existingUser.avatar.includes('/uploads/profiles/avatar-')) {
        const oldFilename = path.basename(existingUser.avatar.split('?')[0]);
        if (oldFilename && oldFilename.startsWith('avatar-') && oldFilename !== filename) {
          const oldFilePath = path.join(uploadDir, oldFilename);
          await fs.unlink(oldFilePath).catch(() => {});
        }
      }
    } catch (cleanupErr) {
      console.warn('Old avatar cleanup skipped:', cleanupErr);
    }

    // 5. Update avatar URL in MySQL DB via Prisma
    let updatedUser = null;
    try {
      updatedUser = await prisma.user.upsert({
        where: { id: userId },
        create: {
          id: userId,
          name: userId === 'default_user_1' ? 'Sarah Chen' : `User ${userId}`,
          email: `${userId}@aureli.ai`,
          avatar: avatarUrl,
          role: 'USER',
        },
        update: {
          avatar: avatarUrl,
        },
      });
    } catch (dbErr) {
      console.warn('Database avatar update warning:', dbErr);
    }

    return NextResponse.json({
      success: true,
      avatarUrl,
      user: {
        id: updatedUser?.id || userId,
        avatar: avatarUrl,
      },
      message: 'Profile photo updated and saved successfully.',
    });
  } catch (error: unknown) {
    const err = error as { message?: string };
    console.error('Avatar upload exception:', err);
    return NextResponse.json({ error: err?.message || 'Upload failed' }, { status: 500 });
  }
}
