import crypto from 'crypto';
import { getServerEnv } from '@/config/env';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // Standard 96-bit IV for AES-GCM
const AUTH_TAG_LENGTH = 16; // 128-bit authentication tag

function getEncryptionKey(): Buffer {
  const env = getServerEnv();
  const secret = env.ENCRYPTION_SECRET;
  // Derive a consistent 32-byte key using SHA-256
  return crypto.createHash('sha256').update(secret).digest();
}

export interface EncryptedData {
  ciphertext: string; // Base64 combined payload iv:tag:encrypted
  version: number;
}

/**
 * Encrypt plaintext using AES-256-GCM.
 */
export function encryptCredential(plaintext: string): EncryptedData {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);

  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });

  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);

  const tag = cipher.getAuthTag();

  // Combine iv (12B) + tag (16B) + ciphertext
  const combined = Buffer.concat([iv, tag, encrypted]).toString('base64');

  return {
    ciphertext: combined,
    version: 1,
  };
}

/**
 * Decrypt ciphertext using AES-256-GCM.
 */
export function decryptCredential(ciphertextBase64: string): string {
  const key = getEncryptionKey();
  const buffer = Buffer.from(ciphertextBase64, 'base64');

  if (buffer.length < IV_LENGTH + AUTH_TAG_LENGTH) {
    throw new Error('Invalid encrypted payload length');
  }

  const iv = buffer.subarray(0, IV_LENGTH);
  const tag = buffer.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
  const encrypted = buffer.subarray(IV_LENGTH + AUTH_TAG_LENGTH);

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });

  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);

  return decrypted.toString('utf8');
}

