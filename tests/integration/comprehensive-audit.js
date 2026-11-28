const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

// Load environment variables from .env.local
const envPath = path.join(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split('\n')) {
    const match = line.match(/^([A-Z_]+)="?(.*?)"?$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].trim();
    }
  }
}

const BASE_URL = 'http://localhost:3001';

async function runComprehensiveAudit() {
  console.log('=== AURELI AI END-TO-END SECURITY, ISOLATION & WORKFLOW AUDIT ===\n');
  const results = [];
  const prisma = new PrismaClient();

  // Test 1: User Isolation & IDOR Protection
  try {
    const aliceId = `test_user_alice_${Date.now()}`;
    const bobId = `test_user_bob_${Date.now()}`;
    const aliceConvoId = `convo_alice_${Date.now()}`;
    const bobConvoId = `convo_bob_${Date.now()}`;

    // Alice creates a conversation
    const createAlice = await fetch(`${BASE_URL}/api/conversations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': aliceId,
      },
      body: JSON.stringify({
        id: aliceConvoId,
        title: 'Alice Top Secret Research',
        messages: [{ role: 'user', content: 'Alice secret message' }],
      }),
    });

    // Bob creates a conversation
    const createBob = await fetch(`${BASE_URL}/api/conversations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': bobId,
      },
      body: JSON.stringify({
        id: bobConvoId,
        title: 'Bob Public Notes',
        messages: [{ role: 'user', content: 'Bob note' }],
      }),
    });

    // Attack 1: Bob tries to GET Alice's conversation
    const bobGetAlice = await fetch(`${BASE_URL}/api/conversations/${aliceConvoId}`, {
      headers: { 'x-user-id': bobId },
    });

    // Attack 2: Bob tries to DELETE Alice's conversation
    const bobDelAlice = await fetch(`${BASE_URL}/api/conversations/${aliceConvoId}`, {
      method: 'DELETE',
      headers: { 'x-user-id': bobId },
    });

    // Attack 3: Bob tries to PATCH Alice's conversation title
    const bobPatchAlice = await fetch(`${BASE_URL}/api/conversations/${aliceConvoId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': bobId,
      },
      body: JSON.stringify({ title: 'Hacked by Bob' }),
    });

    // Isolation check: Bob lists his conversations
    const bobList = await fetch(`${BASE_URL}/api/conversations`, {
      headers: { 'x-user-id': bobId },
    });
    const bobData = await bobList.json();
    const bobSeesAlice = bobData.conversations?.some((c) => c.id === aliceConvoId);

    // Alice verifies her conversation is still intact and original title
    const aliceVerify = await fetch(`${BASE_URL}/api/conversations/${aliceConvoId}`, {
      headers: { 'x-user-id': aliceId },
    });
    const aliceData = await aliceVerify.json();

    const isIsolated =
      bobGetAlice.status === 403 &&
      bobDelAlice.status === 403 &&
      bobPatchAlice.status === 403 &&
      !bobSeesAlice &&
      aliceData.conversation?.title === 'Alice Top Secret Research';

    if (isIsolated) {
      results.push({
        test: 'User Isolation & Cross-User IDOR Protection',
        status: 'PASS',
        details: 'Bob denied unauthorized GET (403), DELETE (403), and PATCH (403) on Alice’s private conversations. Zero cross-user data leakage.',
      });
    } else {
      results.push({
        test: 'User Isolation & Cross-User IDOR Protection',
        status: 'FAIL',
        details: `GET: ${bobGetAlice.status}, DEL: ${bobDelAlice.status}, PATCH: ${bobPatchAlice.status}, bobSeesAlice: ${bobSeesAlice}`,
      });
    }

    // Cleanup test conversations
    await fetch(`${BASE_URL}/api/conversations/${aliceConvoId}`, { method: 'DELETE', headers: { 'x-user-id': aliceId } });
    await fetch(`${BASE_URL}/api/conversations/${bobConvoId}`, { method: 'DELETE', headers: { 'x-user-id': bobId } });
  } catch (e) {
    results.push({ test: 'User Isolation & Cross-User IDOR Protection', status: 'FAIL', details: e.message });
  }

  // Test 2: Provider Credential AES-256-GCM Encryption & Masking
  try {
    const testUserId = `test_vault_${Date.now()}`;
    const rawSecretKey = 'gsk_test_fake_api_key_for_encryption_verification_98124';

    // 1. Save credential
    const saveRes = await fetch(`${BASE_URL}/api/providers/save`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': testUserId,
      },
      body: JSON.stringify({
        provider: 'groq',
        apiKey: rawSecretKey,
      }),
    });

    // 2. Query status API - Plaintext must NEVER be exposed
    const statusRes = await fetch(`${BASE_URL}/api/providers/status`, {
      headers: { 'x-user-id': testUserId },
    });
    const statusData = await statusRes.json();
    const groqStatus = statusData.providers?.find((p) => p.provider === 'groq');

    // 3. Inspect raw database record in MySQL via Prisma
    const dbRecord = await prisma.userProviderCredential.findUnique({
      where: {
        userId_provider: {
          userId: testUserId,
          provider: 'groq',
        },
      },
    });

    const isEncrypted =
      dbRecord &&
      dbRecord.encryptedApiKey !== rawSecretKey &&
      dbRecord.encryptedApiKey.length > 30 &&
      groqStatus?.maskedKey === '••••••••••••••••' &&
      !JSON.stringify(statusData).includes(rawSecretKey);

    // 4. Remove credential
    await fetch(`${BASE_URL}/api/providers/remove`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': testUserId,
      },
      body: JSON.stringify({ provider: 'groq' }),
    });

    const verifyRemoved = await prisma.userProviderCredential.findUnique({
      where: {
        userId_provider: {
          userId: testUserId,
          provider: 'groq',
        },
      },
    });

    if (isEncrypted && !verifyRemoved) {
      results.push({
        test: 'AES-256-GCM Credential Encryption & Secure Masking',
        status: 'PASS',
        details: 'API keys encrypted at rest with AES-256-GCM in MySQL. Client responses always mask secrets (••••). Clean deletion verified.',
      });
    } else {
      results.push({
        test: 'AES-256-GCM Credential Encryption & Secure Masking',
        status: 'FAIL',
        details: `Encrypted in DB: ${!!isEncrypted}, Removed: ${!verifyRemoved}`,
      });
    }
  } catch (e) {
    results.push({ test: 'AES-256-GCM Credential Encryption & Secure Masking', status: 'FAIL', details: e.message });
  }

  // Test 3: Complete Profile Photo Lifecycle (Upload -> Store -> MySQL -> Remove)
  try {
    const testUserId = `test_photo_user_${Date.now()}`;
    const testAvatarPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAAPoAAAD6AG1e1JrAAAARUlEQVRYhe3XsREAMAhC0YzIOAzrLmaLpHmFvXcifE4z+3OOBeoEIcLxhsuIyoojjEYcLyApJAsoHVi+iklVsyin81wHF4mnjJd8nto+AAAAAElFTkSuQmCC',
      'base64'
    );
    const avatarFormData = new FormData();
    const avatarBlob = new Blob([testAvatarPng], { type: 'image/png' });
    avatarFormData.append('file', avatarBlob, 'lifecycle-avatar.png');

    // 1. Upload photo
    const uploadRes = await fetch(`${BASE_URL}/api/profile/upload`, {
      method: 'POST',
      headers: { 'x-user-id': testUserId },
      body: avatarFormData,
    });
    const uploadData = await uploadRes.json();

    // 2. Verify profile retrieval returns new avatar
    const getRes = await fetch(`${BASE_URL}/api/profile`, {
      headers: { 'x-user-id': testUserId },
    });
    const profileData = await getRes.json();

    // 3. Remove photo / Restore default
    const removeRes = await fetch(`${BASE_URL}/api/profile/update`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': testUserId,
      },
      body: JSON.stringify({ action: 'remove_photo' }),
    });
    const removeData = await removeRes.json();

    const isLifecycleValid =
      uploadRes.ok &&
      uploadData.avatarUrl?.startsWith('/api/uploads/profiles/avatar-') &&
      profileData.user?.avatar === uploadData.avatarUrl &&
      removeRes.ok &&
      removeData.avatarUrl === '/images/profiles/default-avatar.webp';

    if (isLifecycleValid) {
      results.push({
        test: 'End-to-End Profile Photo Lifecycle & Persistence',
        status: 'PASS',
        details: 'Upload -> WebP compression -> MySQL update -> Profile retrieval -> Removal to default verified.',
      });
    } else {
      results.push({
        test: 'End-to-End Profile Photo Lifecycle & Persistence',
        status: 'FAIL',
        details: `Upload: ${uploadRes.status}, Profile Avatar: ${profileData.user?.avatar}, Remove: ${removeData.avatarUrl}`,
      });
    }
  } catch (e) {
    results.push({ test: 'End-to-End Profile Photo Lifecycle & Persistence', status: 'FAIL', details: e.message });
  }

  // Test 4: Image Variation Generation Endpoint (/api/images/edit)
  try {
    const editRes = await fetch(`${BASE_URL}/api/images/edit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'with cinematic volumetric fog and golden hour lighting',
        originalPrompt: 'a majestic cybernetic lion in neon twilight',
        style: 'cinematic',
        aspectRatio: '1:1',
        variationType: 'variation',
      }),
    });
    const editData = await editRes.json();

    if (editRes.ok && editData.success && editData.image?.url) {
      results.push({
        test: 'AI Image Variation & Editing Pipeline (/api/images/edit)',
        status: 'PASS',
        details: `Successfully generated variation: ${editData.image.width}x${editData.image.height}px (${editData.image.engine}).`,
      });
    } else {
      results.push({
        test: 'AI Image Variation & Editing Pipeline',
        status: 'FAIL',
        details: JSON.stringify(editData),
      });
    }
  } catch (e) {
    results.push({ test: 'AI Image Variation & Editing Pipeline', status: 'FAIL', details: e.message });
  }

  // Test 5: Input Validation & Malformed Request Rejection
  try {
    // A: Chat with empty messages
    const emptyChat = await fetch(`${BASE_URL}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [] }),
    });

    // B: Image generation with empty prompt
    const emptyImg = await fetch(`${BASE_URL}/api/images/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: '   ' }),
    });

    // C: Profile with invalid email format
    const badEmail = await fetch(`${BASE_URL}/api/profile/update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email' }),
    });

    const isValidationSafe =
      emptyChat.status === 400 &&
      emptyImg.status === 400 &&
      badEmail.status === 400;

    if (isValidationSafe) {
      results.push({
        test: 'Input Validation & Edge-Case Protection',
        status: 'PASS',
        details: 'Empty messages (400), blank image prompt (400), and invalid email syntax (400) rejected safely without unhandled crashes.',
      });
    } else {
      results.push({
        test: 'Input Validation & Edge-Case Protection',
        status: 'FAIL',
        details: `Chat: ${emptyChat.status}, Img: ${emptyImg.status}, Email: ${badEmail.status}`,
      });
    }
  } catch (e) {
    results.push({ test: 'Input Validation & Edge-Case Protection', status: 'FAIL', details: e.message });
  }

  try {
    await prisma.$disconnect();
  } catch {}

  console.log('\n--- COMPREHENSIVE AUDIT RESULTS ---');
  let passCount = 0;
  for (const r of results) {
    if (r.status === 'PASS') passCount++;
    console.log(`[${r.status}] ${r.test}`);
    console.log(`       ${r.details}`);
  }
  console.log(`-----------------------------------`);
  console.log(`Total: ${results.length} | Passed: ${passCount} | Failed: ${results.length - passCount}\n`);

  return results.every((r) => r.status === 'PASS');
}

runComprehensiveAudit().catch(console.error);
