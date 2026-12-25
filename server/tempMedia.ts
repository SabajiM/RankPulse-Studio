import crypto from 'node:crypto';

interface TempMediaRecord {
  buffer: Buffer;
  mimeType: string;
  expiresAt: number;
}

const TTL_MS = 5 * 60 * 1000;
const MAX_ENTRIES = 25;
const MAX_BYTES = 5 * 1024 * 1024;

const store = new Map<string, TempMediaRecord>();

function pruneExpired() {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (entry.expiresAt <= now) {
      store.delete(key);
    }
  }
}

export function storeTempMedia(buffer: Buffer, mimeType: string): string {
  pruneExpired();
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_BYTES) {
    throw new Error('Rendered image exceeds the 5MB temporary upload limit.');
  }
  if (store.size >= MAX_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (oldestKey) store.delete(oldestKey);
  }
  const token = crypto.randomBytes(24).toString('hex');
  store.set(token, {
    buffer,
    mimeType,
    expiresAt: Date.now() + TTL_MS,
  });
  return token;
}

export function getTempMedia(token: string): { buffer: Buffer; mimeType: string } | null {
  if (!/^[a-f0-9]{48}$/.test(token)) {
    return null;
  }
  pruneExpired();
  const entry = store.get(token);
  if (!entry) return null;
  return { buffer: entry.buffer, mimeType: entry.mimeType };
}
