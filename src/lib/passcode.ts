/**
 * Client-side salted SHA-256 passcode hashing using Web Crypto API.
 * Plaintext 4-digit passcodes are never persisted to Firestore or localStorage.
 */

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generatePasscodeSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return toHex(bytes); // 32 hex chars
}

export async function hashPasscode(pin: string, salt: string): Promise<string> {
  const normalized = pin.trim();
  const encoder = new TextEncoder();
  const data = encoder.encode(`mochinote:v1:${salt}:${normalized}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return toHex(new Uint8Array(digest)); // 64 hex chars
}

export async function verifyPasscode(
  pin: string,
  salt: string,
  expectedHash: string,
): Promise<boolean> {
  if (!salt || !expectedHash || !/^\d{4}$/.test(pin)) {
    return false;
  }
  const computed = await hashPasscode(pin, salt);
  if (computed.length !== expectedHash.length) {
    return false;
  }
  // Constant-time string comparison
  let diff = 0;
  for (let i = 0; i < computed.length; i += 1) {
    diff |= computed.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return diff === 0;
}
