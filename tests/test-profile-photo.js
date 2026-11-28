const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { PrismaClient } = require('@prisma/client');

async function testProfilePhotoSystem() {
  console.log('=== AURELI AI PROFILE PHOTO SYSTEM VERIFICATION ===\n');
  const prisma = new PrismaClient();
  const baseUrl = 'http://localhost:3001';

  try {
    // 1. Create a test image using sharp
    const testImageBuffer = await sharp({
      create: {
        width: 300,
        height: 300,
        channels: 4,
        background: { r: 120, g: 59, b: 255, alpha: 1 }
      }
    }).png().toBuffer();

    console.log('[1] Created test PNG image in-memory (size:', testImageBuffer.length, 'bytes)');

    // 2. Test uploading via FormData (simulating SettingsModal save)
    const formData = new FormData();
    const blob = new Blob([testImageBuffer], { type: 'image/png' });
    formData.append('file', blob, 'my-test-avatar.png');
    formData.append('croppedImage', `data:image/png;base64,${testImageBuffer.toString('base64')}`);

    const uploadRes = await fetch(`${baseUrl}/api/profile/upload`, {
      method: 'POST',
      body: formData,
    });

    const uploadData = await uploadRes.json();
    console.log('[2] Upload Response Status:', uploadRes.status);
    console.log('    Response body:', uploadData);

    if (!uploadRes.ok || !uploadData.avatarUrl) {
      throw new Error(`Upload failed: ${JSON.stringify(uploadData)}`);
    }

    const uploadedAvatarUrl = uploadData.avatarUrl;
    console.log('    Uploaded avatar URL:', uploadedAvatarUrl);

    // 3. Verify file exists on disk
    const filename = path.basename(uploadedAvatarUrl.split('?')[0]);
    const filePath = path.join(process.cwd(), 'public', 'uploads', 'profiles', filename);
    const fileExists = fs.existsSync(filePath);
    console.log('[3] File exists on disk at:', filePath, '->', fileExists);
    if (!fileExists) {
      throw new Error(`File does not exist on disk: ${filePath}`);
    }

    // Verify sharp metadata of saved file
    const savedMeta = await sharp(filePath).metadata();
    console.log('    Saved image metadata:', { format: savedMeta.format, width: savedMeta.width, height: savedMeta.height });

    // 4. Verify MySQL Database record has been updated
    const userInDb = await prisma.user.findUnique({
      where: { id: 'default_user_1' },
    });
    console.log('[4] User record in MySQL DB:');
    console.log('    id:', userInDb.id);
    console.log('    name:', userInDb.name);
    console.log('    email:', userInDb.email);
    console.log('    avatar in DB:', userInDb.avatar);

    if (userInDb.avatar !== uploadedAvatarUrl) {
      throw new Error(`Database avatar mismatch! Expected: ${uploadedAvatarUrl}, Got: ${userInDb.avatar}`);
    }
    console.log('    >>> MySQL Persistence Verified: MATCHES uploaded avatar URL!');

    // 5. Test GET /api/profile endpoint (re-login / refresh simulation)
    const profileRes = await fetch(`${baseUrl}/api/profile`);
    const profileData = await profileRes.json();
    console.log('[5] GET /api/profile Response:', profileData.profile?.avatar);
    if (profileData.profile?.avatar !== uploadedAvatarUrl) {
      throw new Error(`GET /api/profile did not return updated avatar!`);
    }
    console.log('    >>> Immediate Profile Synchronization Verified!');

    // 6. Test password change
    const pwdRes = await fetch(`${baseUrl}/api/profile/update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newPassword: 'SecureAureliPassword99!' }),
    });
    const pwdData = await pwdRes.json();
    console.log('[6] Password Update Response:', pwdData);
    if (!pwdRes.ok) {
      throw new Error(`Password update failed: ${JSON.stringify(pwdData)}`);
    }

    const userWithPwd = await prisma.user.findUnique({ where: { id: 'default_user_1' } });
    console.log('    Password hash in DB:', userWithPwd.passwordHash ? 'SET (length ' + userWithPwd.passwordHash.length + ')' : 'NULL');

    // 7. Test removing photo / restoring default avatar
    const removeRes = await fetch(`${baseUrl}/api/profile/update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'remove_photo' }),
    });
    const removeData = await removeRes.json();
    console.log('[7] Remove Photo Response:', removeData);

    const userAfterRemove = await prisma.user.findUnique({ where: { id: 'default_user_1' } });
    console.log('    Avatar in DB after removal:', userAfterRemove.avatar);
    if (userAfterRemove.avatar !== '/images/profiles/default-avatar.webp') {
      throw new Error(`Avatar in DB not restored to default!`);
    }

    // Verify old file was cleaned up
    const oldFileStillExists = fs.existsSync(filePath);
    console.log('    Old uploaded file deleted from disk:', !oldFileStillExists);

    // 8. Test invalid image rejection
    const invalidForm = new FormData();
    const badBlob = new Blob([Buffer.from('not an image at all', 'utf8')], { type: 'image/png' });
    invalidForm.append('file', badBlob, 'fake.png');

    const badRes = await fetch(`${baseUrl}/api/profile/upload`, {
      method: 'POST',
      body: invalidForm,
    });
    console.log('[8] Invalid Image Rejection Status (Expected 400):', badRes.status);
    const badData = await badRes.json();
    console.log('    Rejection error message:', badData.error);
    if (badRes.status !== 400) {
      throw new Error(`Expected HTTP 400 for corrupted image!`);
    }

    console.log('\n========================================');
    console.log('ALL PROFILE PHOTO & SETTINGS TESTS PASSED!');
    console.log('========================================\n');
  } finally {
    await prisma.$disconnect();
  }
}

testProfilePhotoSystem().catch((err) => {
  console.error('TEST ERROR:', err);
  process.exit(1);
});

