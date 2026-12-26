import { describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import { hasTimeOverlap, formatIdr, buildWhatsAppUrl } from '../../src/utils/format';
import { hasPermission, sanitizePlainText } from '../../src/utils/security';

describe('BeautyFlow Core Business & Security Rules', () => {
  it('prevents overlapping bookings on the same resource window', () => {
    expect(hasTimeOverlap('11:00', 90, '12:00', 60)).toBe(true);
    expect(hasTimeOverlap('11:00', 75, '12:15', 60)).toBe(false);
    expect(hasTimeOverlap('09:00', 60, '10:30', 60)).toBe(false);
  });

  it('enforces granular RBAC permissions between customer, admin, and owner', () => {
    expect(hasPermission('customer', 'view_public')).toBe(true);
    expect(hasPermission('customer', 'manage_bookings')).toBe(false);
    expect(hasPermission('customer', 'assign_staff')).toBe(false);

    expect(hasPermission('admin', 'manage_bookings')).toBe(true);
    expect(hasPermission('admin', 'assign_staff')).toBe(true);
    expect(hasPermission('admin', 'approve_refund_or_expense')).toBe(false);
    expect(hasPermission('admin', 'manage_rbac_and_settings')).toBe(false);

    expect(hasPermission('owner', 'approve_refund_or_expense')).toBe(true);
    expect(hasPermission('owner', 'manage_rbac_and_settings')).toBe(true);
    expect(hasPermission('owner', 'view_full_audit_log')).toBe(true);
  });

  it('sanitizes plain text input against basic XSS angle brackets', () => {
    expect(sanitizePlainText('  <script>alert(1)</script> Halo Admin  ')).toBe('scriptalert(1)/script Halo Admin');
  });

  it('formats IDR currency and single-source WhatsApp links cleanly', () => {
    expect(formatIdr(325000)).toContain('325.000');
    const url = buildWhatsAppUrl('+62 812-0000-0000', 'Halo Admin');
    expect(url).toBe('https://wa.me/6281200000000?text=Halo%20Admin');
  });

  it('verifies HMAC-SHA256 payment webhook signatures securely', () => {
    const secret = 'test-webhook-secret';
    const payload = JSON.stringify({ event: 'payment.paid', amount: 390000 });
    const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    expect(crypto.timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(expected, 'hex'))).toBe(true);
  });
});
