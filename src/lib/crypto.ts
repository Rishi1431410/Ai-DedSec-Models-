import crypto from 'crypto';

const ENCRYPTION_SECRET = process.env.DEDSEC_SECRET_KEY || 'dedsec-local-vault-key-32chars-min!!';
const ALGORITHM = 'aes-256-gcm';

// Derive 32-byte key
function getKey(): Buffer {
  return crypto.createHash('sha256').update(ENCRYPTION_SECRET).digest();
}

/**
 * Encrypt a plaintext secret (API key) using AES-256-GCM.
 * Output format: iv:authTag:ciphertext (hex)
 */
export function encryptSecret(plaintext: string): string {
  if (!plaintext) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, getKey(), iv);
  
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

/**
 * Decrypt a ciphertext encrypted with encryptSecret.
 */
export function decryptSecret(encryptedPayload: string): string {
  if (!encryptedPayload) return '';
  try {
    const parts = encryptedPayload.split(':');
    if (parts.length !== 3) return '';
    
    const [ivHex, authTagHex, encryptedText] = parts;
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    
    const decipher = crypto.createDecipheriv(ALGORITHM, getKey(), iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('Failed to decrypt secret:', err);
    return '';
  }
}

/**
 * Safely mask an API key for UI display (e.g. "sk-proj-...a8F3")
 */
export function maskSecret(secret: string): string {
  if (!secret) return '';
  if (secret.length <= 8) return '********';
  const prefix = secret.slice(0, 4);
  const suffix = secret.slice(-4);
  return `${prefix}...${suffix}`;
}

export interface SessionTokenPayload {
  userId: string;
  userEmail: string;
  role: string;
  iat: number;
  exp: number;
}

/**
 * Creates an encrypted, tamper-proof session token for serverless longevity across reboots.
 */
export function createSessionToken(payload: SessionTokenPayload): string {
  const data = JSON.stringify(payload);
  const encrypted = encryptSecret(data);
  return Buffer.from(encrypted, 'utf8').toString('base64url');
}

/**
 * Verifies and unpacks an encrypted session token.
 */
export function verifySessionToken(token: string): SessionTokenPayload | null {
  if (!token) return null;
  try {
    const rawEncrypted = Buffer.from(token, 'base64url').toString('utf8');
    const decrypted = decryptSecret(rawEncrypted);
    if (!decrypted) return null;
    const payload = JSON.parse(decrypted) as SessionTokenPayload;
    if (payload.exp && Date.now() > payload.exp) {
      return null; // Expired
    }
    return payload;
  } catch {
    return null;
  }
}

