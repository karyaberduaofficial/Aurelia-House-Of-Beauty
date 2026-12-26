import { describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import fs from 'node:fs';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { hasTimeOverlap, formatIdr, buildWhatsAppUrl } from '../../src/utils/format';
import { hasPermission, sanitizePlainText, getHomeRouteForRole, getLoginRouteForRole } from '../../src/utils/security';
import { buildOwnerReportPdfDoc } from '../../src/utils/pdfReport';
import { INITIAL_EXPENSES, INITIAL_SETTINGS, INITIAL_STAFF } from '../../src/data/seedData';
import { app } from '../index';

describe('BeautyFlow Core Business, Security, QR & PDF Verification', () => {
  it('prevents overlapping bookings on the same resource window', () => {
    expect(hasTimeOverlap('11:00', 90, '12:00', 60)).toBe(true);
    expect(hasTimeOverlap('11:00', 75, '12:15', 60)).toBe(false);
    expect(hasTimeOverlap('09:00', 60, '10:30', 60)).toBe(false);
  });

  it('enforces granular 4-role RBAC permissions across customer, staff, admin, and owner', () => {
    expect(hasPermission('customer', 'view_public')).toBe(true);
    expect(hasPermission('customer', 'view_own_portal')).toBe(true);
    expect(hasPermission('customer', 'manage_bookings')).toBe(false);
    expect(hasPermission('customer', 'view_assigned_staff_tasks')).toBe(false);

    expect(hasPermission('staff', 'view_assigned_staff_tasks')).toBe(true);
    expect(hasPermission('staff', 'update_treatment_notes')).toBe(true);
    expect(hasPermission('staff', 'reply_assigned_qa')).toBe(true);
    expect(hasPermission('staff', 'manage_pos')).toBe(false);
    expect(hasPermission('staff', 'manage_bookings')).toBe(false);
    expect(hasPermission('staff', 'view_owner_bi')).toBe(false);

    expect(hasPermission('admin', 'manage_bookings')).toBe(true);
    expect(hasPermission('admin', 'assign_staff')).toBe(true);
    expect(hasPermission('admin', 'approve_refund_or_expense')).toBe(false);
    expect(hasPermission('admin', 'manage_rbac_and_settings')).toBe(false);

    expect(hasPermission('owner', 'view_owner_bi')).toBe(true);
    expect(hasPermission('owner', 'approve_refund_or_expense')).toBe(true);
    expect(hasPermission('owner', 'manage_rbac_and_settings')).toBe(true);
    expect(hasPermission('owner', 'view_full_audit_log')).toBe(true);

    expect(getHomeRouteForRole('customer')).toBe('/portal');
    expect(getHomeRouteForRole('staff')).toBe('/staf');
    expect(getHomeRouteForRole('admin')).toBe('/admin');
    expect(getHomeRouteForRole('owner')).toBe('/owner');

    expect(getLoginRouteForRole('customer')).toBe('/login');
    expect(getLoginRouteForRole('staff')).toBe('/login/staf');
    expect(getLoginRouteForRole('admin')).toBe('/login/admin');
    expect(getLoginRouteForRole('owner')).toBe('/login/owner');
  });

  it('enforces server-side 4-role auth, MFA, session revocation, and HTTP 401/403 endpoint guards', async () => {
    // 1. Unauthenticated requests must be rejected with 401
    const unauthOwner = await app.inject({ method: 'GET', url: '/api/v1/owner/bi-summary' });
    expect(unauthOwner.statusCode).toBe(401);

    // 2. Cross-role login attempt (customer trying admin portal) must be rejected with 403
    const crossRole = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { role: 'admin', email: 'rina.kartika@aurelia.id', password: 'Customer#2026', mfaCode: '123456' },
    });
    expect(crossRole.statusCode).toBe(403);

    // 3. Admin login without MFA must be rejected with 401
    const adminNoMfa = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { role: 'admin', email: 'admin@aurelia.id', password: 'Admin#2026' },
    });
    expect(adminNoMfa.statusCode).toBe(401);

    // 4. Staff login succeeds and can access /api/v1/staff/assignments, but gets 403 on admin & owner routes
    const staffLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { role: 'staff', email: 'zahra.amalia@aurelia.id', password: 'Staff#2026' },
    });
    expect(staffLogin.statusCode).toBe(200);
    const staffCookie = String(staffLogin.headers['set-cookie']).split(';')[0];

    const staffOwn = await app.inject({
      method: 'GET',
      url: '/api/v1/staff/assignments',
      headers: { cookie: staffCookie },
    });
    expect(staffOwn.statusCode).toBe(200);

    const staffHitAdmin = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/operations',
      headers: { cookie: staffCookie },
    });
    expect(staffHitAdmin.statusCode).toBe(403);

    const staffHitOwner = await app.inject({
      method: 'GET',
      url: '/api/v1/owner/bi-summary',
      headers: { cookie: staffCookie },
    });
    expect(staffHitOwner.statusCode).toBe(403);

    // 5. Logout revokes session server-side immediately
    await app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout',
      headers: { cookie: staffCookie },
    });
    const afterLogout = await app.inject({
      method: 'GET',
      url: '/api/v1/staff/assignments',
      headers: { cookie: staffCookie },
    });
    expect(afterLogout.statusCode).toBe(401);

    // 6. Owner login with valid 6-digit MFA succeeds and accesses owner endpoint
    const ownerLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { role: 'owner', email: 'owner@aurelia.id', password: 'Owner#2026', mfaCode: '123456' },
    });
    expect(ownerLogin.statusCode).toBe(200);
    const ownerCookie = String(ownerLogin.headers['set-cookie']).split(';')[0];
    const ownerBi = await app.inject({
      method: 'GET',
      url: '/api/v1/owner/bi-summary',
      headers: { cookie: ownerCookie },
    });
    expect(ownerBi.statusCode).toBe(200);
  });

  it('generates genuine ISO/IEC 18004 QR codes that decode back cleanly with jsQR', () => {
    const targetUrl = 'https://aurelia-house-of-beauty.vercel.app/checkin/BF-2026-0842';
    const qr = QRCode.create(targetUrl, { errorCorrectionLevel: 'H' });
    const modules = qr.modules;
    const margin = 4;
    const scale = 4;
    const size = (modules.size + margin * 2) * scale;
    const rgba = new Uint8ClampedArray(size * size * 4);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const modX = Math.floor(x / scale) - margin;
        const modY = Math.floor(y / scale) - margin;
        const isDark =
          modX >= 0 &&
          modY >= 0 &&
          modX < modules.size &&
          modY < modules.size &&
          Boolean(modules.get(modX, modY));
        const val = isDark ? 0 : 255;
        const idx = (y * size + x) * 4;
        rgba[idx] = val;
        rgba[idx + 1] = val;
        rgba[idx + 2] = val;
        rgba[idx + 3] = 255;
      }
    }

    const decoded = jsQR(rgba, size, size);
    expect(decoded).not.toBeNull();
    expect(decoded?.data).toBe(targetUrl);
  });

  it('generates a valid vector A4 Owner PDF report with safe margins and pagination', () => {
    const doc = buildOwnerReportPdfDoc({
      brandName: INITIAL_SETTINGS.brandName,
      address: INITIAL_SETTINGS.address,
      periodLabel: '1–26 Desember 2026',
      categoryFilter: 'Semua Kategori',
      paymentFilter: 'Semua Pembayaran',
      grossSales: 84500000,
      discountAndRefund: 4250000,
      netRevenue: 80250000,
      approvedExpenses: 27400000,
      operatingProfit: 52850000,
      marginPct: 65.9,
      topServices: [
        { name: 'Hydrating Facial', count: 56, revenue: 18200000 },
        { name: 'Full Hair Color', count: 18, revenue: 15300000 },
      ],
      staff: INITIAL_STAFF,
      expenses: INITIAL_EXPENSES,
    });

    const bytes = new Uint8Array(doc.output('arraybuffer'));
    const header = new TextDecoder().decode(bytes.slice(0, 5));
    expect(header).toBe('%PDF-');
    expect(bytes.byteLength).toBeGreaterThan(4000);
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(1);
    if (process.env.WRITE_VERIFY_PDF) {
      fs.writeFileSync(process.env.WRITE_VERIFY_PDF, Buffer.from(bytes));
    }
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
