import type { BookingRecord } from '../types/domain';

export function generateOpaqueQrToken(bookingCode: string): string {
  const clean = bookingCode.replace(/[^A-Z0-9]/gi, '').toUpperCase();
  let hash = 2166136261;
  const seed = `AURELIA-QR-V3:${clean}`;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const part1 = (hash >>> 0).toString(16).padStart(8, '0').toUpperCase();
  let hash2 = 374761393;
  for (let i = seed.length - 1; i >= 0; i--) {
    hash2 ^= seed.charCodeAt(i);
    hash2 = Math.imul(hash2, 668265263);
  }
  const part2 = (hash2 >>> 0).toString(16).padStart(8, '0').toUpperCase();
  return `AQR-${part1}${part2}`;
}

export function buildBookingQrPayload(booking: Pick<BookingRecord, 'bookingCode' | 'qrToken'>, origin?: string): string {
  const runtimeOrigin = (globalThis as unknown as { location?: { origin?: string } }).location?.origin;
  const base = origin ?? (runtimeOrigin || 'https://aurelia-house-of-beauty.vercel.app');
  const token = booking.qrToken || generateOpaqueQrToken(booking.bookingCode);
  return `${base}/checkin/${encodeURIComponent(booking.bookingCode)}?t=${encodeURIComponent(token)}`;
}

export function parseBookingQrPayload(raw: string): { bookingCode: string; token?: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Format 1: URL https://.../checkin/BF-2026-0842?t=AQR-...
  if (/\/checkin\//i.test(trimmed)) {
    try {
      const normalized = trimmed.startsWith('http') ? trimmed : `https://aurelia.local${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
      const u = new URL(normalized);
      const segments = u.pathname.split('/').filter(Boolean);
      const idx = segments.findIndex((s) => s.toLowerCase() === 'checkin');
      const code = idx >= 0 && segments[idx + 1] ? decodeURIComponent(segments[idx + 1]).trim().toUpperCase() : '';
      const token = u.searchParams.get('t')?.trim() || undefined;
      if (code) return { bookingCode: code, token };
    } catch {
      // fall through
    }
  }

  // Format 2: Pipe delimited AURELIA-QR|BF-2026-0842|AQR-...
  if (trimmed.includes('|')) {
    const parts = trimmed.split('|').map((s) => s.trim());
    const codePart = parts.find((p) => /^BF-\d{4}-\d+$/i.test(p) || /^DM-\d{4}-\d+$/i.test(p));
    const tokPart = parts.find((p) => /^AQR-/i.test(p));
    if (codePart) return { bookingCode: codePart.toUpperCase(), token: tokPart };
  }

  // Format 3: Direct booking code BF-2026-0842 or DM-2026-0101
  const codeMatch = trimmed.match(/(BF|DM)-\d{4}-\d+/i);
  if (codeMatch) {
    return { bookingCode: codeMatch[0].toUpperCase() };
  }

  return null;
}

export function verifyQrTokenMatches(booking: Pick<BookingRecord, 'bookingCode' | 'qrToken'>, providedToken?: string): boolean {
  if (!providedToken) return true; // Direct code entry at desk without query token
  const expected = booking.qrToken || generateOpaqueQrToken(booking.bookingCode);
  return expected.toUpperCase() === providedToken.trim().toUpperCase();
}
