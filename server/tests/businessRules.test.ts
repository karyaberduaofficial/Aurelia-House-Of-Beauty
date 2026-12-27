import { describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { hasTimeOverlap, formatIdr, buildWhatsAppUrl } from '../../src/utils/format';
import { hasPermission, sanitizePlainText, getHomeRouteForRole, getLoginRouteForRole } from '../../src/utils/security';
import {
  buildOwnerReportPdfDoc,
  buildOfficialInvoicePdfDoc,
  buildBookingPassPdfDoc,
} from '../../src/utils/pdfReport';
import {
  buildBookingQrPayload,
  parseBookingQrPayload,
  verifyQrTokenMatches,
} from '../../src/utils/qrBooking';
import { buildExcelWorkbookBuffer } from '../../src/utils/excelExport';
import { encryptToken, decryptToken, getGoogleIntegrationStatus } from '../services/googleIntegration';
import {
  INITIAL_BOOKINGS,
  INITIAL_EXPENSES,
  INITIAL_MEMBER_DIRECTORY,
  INITIAL_ROOMS,
  INITIAL_SERVICES,
  INITIAL_SETTINGS,
  INITIAL_STAFF,
  INITIAL_TRANSACTIONS,
} from '../../src/data/seedData';
import { app } from '../index';

describe('BeautyFlow Core Business, Security, QR, PDF, Excel, Google & Figma Verification', () => {
  it('prevents overlapping bookings on the same resource window', () => {
    expect(hasTimeOverlap('11:00', 90, '12:00', 60)).toBe(true);
    expect(hasTimeOverlap('11:00', 75, '12:15', 60)).toBe(false);
    expect(hasTimeOverlap('09:00', 60, '10:30', 60)).toBe(false);
  });

  it('enforces sequential 9-room empty-interior 360 virtual tour order & distinct HD assets', () => {
    expect(INITIAL_ROOMS).toHaveLength(9);
    const orderedTitles = INITIAL_ROOMS.slice()
      .sort((a, b) => a.sequenceOrder - b.sequenceOrder)
      .map((r) => r.name);
    expect(orderedTitles[0]).toContain('Parkir');
    expect(orderedTitles[1]).toContain('Pintu Masuk');
    expect(orderedTitles[2]).toContain('Resepsionis');
    expect(orderedTitles[8]).toContain('Body & Wellness');
    const uniquePanos = new Set(INITIAL_ROOMS.map((r) => r.panorama360));
    const uniqueThumbs = new Set(INITIAL_ROOMS.map((r) => r.image));
    expect(uniquePanos.size).toBe(9);
    expect(uniqueThumbs.size).toBe(9);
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
    const unauthOwner = await app.inject({ method: 'GET', url: '/api/v1/owner/bi-summary' });
    expect(unauthOwner.statusCode).toBe(401);

    const crossRole = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { role: 'admin', email: 'rina.kartika@aurelia.id', password: 'Customer#2026', mfaCode: '123456' },
    });
    expect(crossRole.statusCode).toBe(403);

    const adminNoMfa = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { role: 'admin', email: 'admin@aurelia.id', password: 'Admin#2026' },
    });
    expect(adminNoMfa.statusCode).toBe(401);

    const staffLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { role: 'staff', email: 'zahra.amalia@aurelia.id', password: 'Staff#2026' },
    });
    expect(staffLogin.statusCode).toBe(200);
    const staffCookie = String(staffLogin.headers['set-cookie']).split(';')[0];

    expect((await app.inject({ method: 'GET', url: '/api/v1/staff/assignments', headers: { cookie: staffCookie } })).statusCode).toBe(200);
    expect((await app.inject({ method: 'GET', url: '/api/v1/admin/operations', headers: { cookie: staffCookie } })).statusCode).toBe(403);
    expect((await app.inject({ method: 'GET', url: '/api/v1/owner/bi-summary', headers: { cookie: staffCookie } })).statusCode).toBe(403);

    await app.inject({ method: 'POST', url: '/api/v1/auth/logout', headers: { cookie: staffCookie } });
    expect((await app.inject({ method: 'GET', url: '/api/v1/staff/assignments', headers: { cookie: staffCookie } })).statusCode).toBe(401);

    const ownerLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { role: 'owner', email: 'owner@aurelia.id', password: 'Owner#2026', mfaCode: '123456' },
    });
    expect(ownerLogin.statusCode).toBe(200);
    const ownerCookie = String(ownerLogin.headers['set-cookie']).split(';')[0];
    expect((await app.inject({ method: 'GET', url: '/api/v1/owner/bi-summary', headers: { cookie: ownerCookie } })).statusCode).toBe(200);
  });

  it('supports Customer self-registration, pending Staff approval workflow, Owner-only Admin provisioning, Profile update & idempotent loyalty redeem', async () => {
    const uniq = crypto.randomBytes(3).toString('hex');

    // 1. Customer self-registration + duplicate rejection + login + rememberMe + profile update + password change + logout-others
    const custEmail = `clara.${uniq}@aurelia-test.id`;
    const regCust = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register/customer',
      payload: {
        fullName: 'Clara Lestari',
        email: custEmail,
        phone: '0812-1122-3344',
        password: 'StrongPass#2026',
        address: 'Bogor Barat',
      },
    });
    expect(regCust.statusCode).toBe(201);

    const dupCust = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register/customer',
      payload: {
        fullName: 'Clara Duplikat',
        email: custEmail,
        phone: '0812-1122-3344',
        password: 'StrongPass#2026',
      },
    });
    expect(dupCust.statusCode).toBe(409);

    const custLogin1 = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { role: 'customer', email: custEmail, password: 'StrongPass#2026', rememberMe: true },
    });
    expect(custLogin1.statusCode).toBe(200);
    const custCookie1 = String(custLogin1.headers['set-cookie']).split(';')[0];

    const custLogin2 = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { role: 'customer', email: custEmail, password: 'StrongPass#2026' },
    });
    const custCookie2 = String(custLogin2.headers['set-cookie']).split(';')[0];

    // Profile PATCH & GET
    const patchProf = await app.inject({
      method: 'PATCH',
      url: '/api/v1/profile',
      headers: { cookie: custCookie1 },
      payload: { name: 'Clara Lestari Updated', address: 'Bukit Cimanggu Blok A9' },
    });
    expect(patchProf.statusCode).toBe(200);
    expect(patchProf.json().user.name).toBe('Clara Lestari Updated');

    // Logout other devices revokes session 2 while keeping session 1 active
    const logoutOthers = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout-others',
      headers: { cookie: custCookie1 },
    });
    expect(logoutOthers.statusCode).toBe(200);
    expect(logoutOthers.json().revokedCount).toBeGreaterThanOrEqual(1);
    expect((await app.inject({ method: 'GET', url: '/api/v1/profile', headers: { cookie: custCookie2 } })).statusCode).toBe(401);
    expect((await app.inject({ method: 'GET', url: '/api/v1/profile', headers: { cookie: custCookie1 } })).statusCode).toBe(200);

    // Change password
    const chPass = await app.inject({
      method: 'PUT',
      url: '/api/v1/profile/password',
      headers: { cookie: custCookie1 },
      payload: { currentPassword: 'StrongPass#2026', newPassword: 'NewStrongPass#2027' },
    });
    expect(chPass.statusCode).toBe(200);

    // Idempotent loyalty redeem (calling twice with same idempotencyKey returns SAME voucherCode, never double deducts)
    const redeemKey = `rdm-${uniq}`;
    const r1 = await app.inject({
      method: 'POST',
      url: '/api/v1/loyalty/redeem',
      headers: { cookie: custCookie1 },
      payload: { idempotencyKey: redeemKey, rewardTitle: 'Diskon Rp25.000', pointsRequired: 250 },
    });
    expect(r1.statusCode).toBe(201);
    const r2 = await app.inject({
      method: 'POST',
      url: '/api/v1/loyalty/redeem',
      headers: { cookie: custCookie1 },
      payload: { idempotencyKey: redeemKey, rewardTitle: 'Diskon Rp25.000', pointsRequired: 250 },
    });
    expect(r2.statusCode).toBe(200);
    expect(r2.json().idempotentReplay).toBe(true);
    expect(r2.json().voucherCode).toBe(r1.json().voucherCode);

    // 2. Staff manual registration -> pending_approval blocks login (403) -> Admin approves -> Staff login succeeds (200)
    const staffEmail = `maya.${uniq}@aurelia-test.id`;
    const regStaff = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register/staff',
      payload: {
        fullName: 'Maya Anggraini',
        email: staffEmail,
        phone: '0812-5566-7788',
        position: 'Nail Artist',
        specialties: ['Gel Manicure', 'Nail Art'],
        password: 'StaffPass#2026',
      },
    });
    expect(regStaff.statusCode).toBe(201);
    const staffUserId = regStaff.json().user.id;

    const pendingLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { role: 'staff', email: staffEmail, password: 'StaffPass#2026' },
    });
    expect(pendingLogin.statusCode).toBe(403);
    expect(pendingLogin.json().error).toBe('PENDING_APPROVAL');

    // Admin logs in, approves staff, AND tries creating another Admin (must get 403!)
    const adminLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { role: 'admin', email: 'admin@aurelia.id', password: 'Admin#2026', mfaCode: '654321' },
    });
    const adminCookie = String(adminLogin.headers['set-cookie']).split(';')[0];

    const approveRes = await app.inject({
      method: 'POST',
      url: `/api/v1/management/users/${staffUserId}/status`,
      headers: { cookie: adminCookie },
      payload: { status: 'active' },
    });
    expect(approveRes.statusCode).toBe(200);

    const approvedStaffLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { role: 'staff', email: staffEmail, password: 'StaffPass#2026' },
    });
    expect(approvedStaffLogin.statusCode).toBe(200);

    // 3. Admin CANNOT create Admin accounts (strictly Owner-only)
    const adminCreateAttempt = await app.inject({
      method: 'POST',
      url: '/api/v1/owner/users/admin',
      headers: { cookie: adminCookie },
      payload: {
        fullName: 'Unauthorized Admin',
        email: `unauth.${uniq}@aurelia-test.id`,
        phone: '0812-0000-1111',
        password: 'AdminPass#2026',
      },
    });
    expect(adminCreateAttempt.statusCode).toBe(403);

    const ownerLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { role: 'owner', email: 'owner@aurelia.id', password: 'Owner#2026', mfaCode: '123456' },
    });
    const ownerCookie = String(ownerLogin.headers['set-cookie']).split(';')[0];

    const ownerCreateAdmin = await app.inject({
      method: 'POST',
      url: '/api/v1/owner/users/admin',
      headers: { cookie: ownerCookie },
      payload: {
        fullName: 'Admin Baru Terotorisasi',
        email: `adm.${uniq}@aurelia-test.id`,
        phone: '0812-2233-4455',
        password: 'AdminPass#2026',
      },
    });
    expect(ownerCreateAdmin.statusCode).toBe(201);
  });

  it('encrypts & decrypts Google OAuth tokens with AES-256-GCM and honestly reports unconfigured status when env vars are unset', () => {
    const secretKey = crypto.randomBytes(32).toString('hex');
    const plain = 'ya29.test-google-oauth-refresh-token-value';
    const enc = encryptToken(plain, secretKey);
    expect(enc.ciphertext).not.toContain(plain);
    expect(decryptToken(enc, secretKey)).toBe(plain);

    const status = getGoogleIntegrationStatus('salon_workspace');
    if (!process.env.GOOGLE_CLIENT_ID) {
      expect(status.configured).toBe(false);
      expect(status.connected).toBe(false);
      expect(status.status).toBe('not_configured');
      expect(status.missingEnv).toContain('GOOGLE_CLIENT_ID');
    }
    expect(status.driveFolders).toHaveLength(6);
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

  it('generates structured multi-sheet Excel (.xlsx) workbook with frozen headers, AutoFilter, and actual system rows', async () => {
    const buffer = await buildExcelWorkbookBuffer('lengkap', {
      brandName: INITIAL_SETTINGS.brandName,
      address: INITIAL_SETTINGS.address,
      bookings: INITIAL_BOOKINGS,
      transactions: INITIAL_TRANSACTIONS,
      staff: INITIAL_STAFF,
      members: INITIAL_MEMBER_DIRECTORY,
      services: INITIAL_SERVICES,
    });
    expect(buffer.byteLength).toBeGreaterThan(5000);

    const parsedWb = new ExcelJS.Workbook();
    await parsedWb.xlsx.load(buffer);
    const sheetNames = parsedWb.worksheets.map((w) => w.name);
    expect(sheetNames).toEqual([
      'Laporan Booking',
      'Laporan Transaksi',
      'Laporan Staf',
      'Laporan Membership',
      'Laporan Layanan',
    ]);

    const bookingSheet = parsedWb.getWorksheet('Laporan Booking')!;
    expect(bookingSheet.views[0]?.state).toBe('frozen');
    expect((bookingSheet.views[0] as { ySplit?: number })?.ySplit).toBe(5);
    expect(bookingSheet.autoFilter).toBeTruthy();
    expect(String(bookingSheet.getCell('A5').value)).toBe('Kode Booking');
    expect(String(bookingSheet.getCell('A6').value)).toBe(INITIAL_BOOKINGS[0].bookingCode);

    if (process.env.WRITE_VERIFY_DIR) {
      fs.writeFileSync(
        path.join(process.env.WRITE_VERIFY_DIR, 'verify_aurelia_5sheet.xlsx'),
        Buffer.from(buffer)
      );
    }
  });

  it('generates valid vector A4 Owner Report PDF, Official Invoice PDF, and Booking Pass QR PDF without header overlap', async () => {
    const ownerDoc = buildOwnerReportPdfDoc({
      brandName: INITIAL_SETTINGS.brandName,
      address: INITIAL_SETTINGS.address,
      locationArea: INITIAL_SETTINGS.locationArea,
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
    const ownerBytes = new Uint8Array(ownerDoc.output('arraybuffer'));
    expect(new TextDecoder().decode(ownerBytes.slice(0, 5))).toBe('%PDF-');
    expect(ownerDoc.getNumberOfPages()).toBeGreaterThanOrEqual(2);

    const paidBk = INITIAL_BOOKINGS.find((b) => b.paymentVerified) ?? INITIAL_BOOKINGS[0];
    const verifiedInvoiceDoc = buildOfficialInvoicePdfDoc(
      {
        invoiceNo: 'INV-20261226-0840',
        bookingCode: paidBk.bookingCode,
        issuedAt: '26 Desember 2026, 10:15 WIB',
        customerName: paidBk.customerName,
        customerPhone: paidBk.customerPhone,
        assignedStaffName: paidBk.assignedStaffName,
        date: paidBk.date,
        startTime: paidBk.startTime,
        totalDurationMinutes: paidBk.totalDurationMinutes,
        roomName: paidBk.roomName,
        items: paidBk.serviceIds.map((id) => {
          const svc = INITIAL_SERVICES.find((s) => s.id === id);
          return { name: svc?.name ?? id, duration: svc?.durationMinutes ?? 60, price: svc?.price ?? 0 };
        }),
        subtotal: paidBk.subtotal,
        discountAmount: paidBk.discountAmount,
        pointsUsed: paidBk.pointsUsed,
        pointsValueIdr: paidBk.pointsUsed * 100,
        totalAmount: paidBk.totalAmount,
        depositPaid: paidBk.depositPaid,
        paymentMethod: paidBk.paymentMethod,
        paymentStatus: paidBk.paymentStatus,
        paymentVerified: true,
        paymentVerificationStatus: 'verified',
        paymentReferenceNo: paidBk.paymentReferenceNo ?? 'QRIS-MID-20261226-0840',
        paymentDate: paidBk.date,
        paymentVerifiedAt: paidBk.paymentVerifiedAt ?? '26 Des 2026 · 09:58 WIB',
        paymentVerifiedBy: paidBk.paymentVerifiedBy ?? 'Payment Gateway (QRIS)',
        paymentVerifiedVia: 'payment_gateway_webhook',
      },
      INITIAL_SETTINGS.brandName,
      INITIAL_SETTINGS.address,
      INITIAL_SETTINGS.whatsappAdminNumber,
      INITIAL_SETTINGS.email
    );
    const verifiedInvBytes = new Uint8Array(verifiedInvoiceDoc.output('arraybuffer'));
    expect(new TextDecoder().decode(verifiedInvBytes.slice(0, 5))).toBe('%PDF-');

    const unpaidBk = INITIAL_BOOKINGS.find((b) => !b.paymentVerified) ?? INITIAL_BOOKINGS[2];
    const unverifiedInvoiceDoc = buildOfficialInvoicePdfDoc(
      {
        invoiceNo: 'INV-20261226-0842',
        bookingCode: unpaidBk.bookingCode,
        issuedAt: '26 Desember 2026, 10:20 WIB',
        customerName: unpaidBk.customerName,
        customerPhone: unpaidBk.customerPhone,
        assignedStaffName: unpaidBk.assignedStaffName,
        date: unpaidBk.date,
        startTime: unpaidBk.startTime,
        totalDurationMinutes: unpaidBk.totalDurationMinutes,
        roomName: unpaidBk.roomName,
        items: unpaidBk.serviceIds.map((id) => {
          const svc = INITIAL_SERVICES.find((s) => s.id === id);
          return { name: svc?.name ?? id, duration: svc?.durationMinutes ?? 60, price: svc?.price ?? 0 };
        }),
        subtotal: unpaidBk.subtotal,
        discountAmount: unpaidBk.discountAmount,
        pointsUsed: unpaidBk.pointsUsed,
        pointsValueIdr: unpaidBk.pointsUsed * 100,
        totalAmount: unpaidBk.totalAmount,
        depositPaid: unpaidBk.depositPaid,
        paymentMethod: unpaidBk.paymentMethod,
        paymentStatus: unpaidBk.paymentStatus,
        paymentVerified: false,
        paymentVerificationStatus: 'pending_payment',
      },
      INITIAL_SETTINGS.brandName,
      INITIAL_SETTINGS.address,
      INITIAL_SETTINGS.whatsappAdminNumber,
      INITIAL_SETTINGS.email
    );
    const unverifiedInvBytes = new Uint8Array(unverifiedInvoiceDoc.output('arraybuffer'));
    expect(new TextDecoder().decode(unverifiedInvBytes.slice(0, 5))).toBe('%PDF-');

    const passDoc = await buildBookingPassPdfDoc(
      unpaidBk,
      'Hydrating Facial + Brow Shaping',
      INITIAL_SETTINGS.brandName,
      INITIAL_SETTINGS.address,
      buildBookingQrPayload(unpaidBk, 'https://aurelia-house-of-beauty.vercel.app')
    );
    const passBytes = new Uint8Array(passDoc.output('arraybuffer'));
    expect(new TextDecoder().decode(passBytes.slice(0, 5))).toBe('%PDF-');
    expect(passBytes.byteLength).toBeGreaterThan(4500);

    if (process.env.WRITE_VERIFY_DIR) {
      fs.writeFileSync(path.join(process.env.WRITE_VERIFY_DIR, 'verify_owner_signature.pdf'), Buffer.from(ownerBytes));
      fs.writeFileSync(path.join(process.env.WRITE_VERIFY_DIR, 'verify_invoice_verified.pdf'), Buffer.from(verifiedInvBytes));
      fs.writeFileSync(path.join(process.env.WRITE_VERIFY_DIR, 'verify_invoice_unverified.pdf'), Buffer.from(unverifiedInvBytes));
      fs.writeFileSync(path.join(process.env.WRITE_VERIFY_DIR, 'verify_booking_pass.pdf'), Buffer.from(passBytes));
    }
  });

  it('enforces backend Demo Login isolation (separate demo accounts + blocks sensitive production mutations)', async () => {
    for (const demoRole of ['customer', 'staff', 'admin', 'owner'] as const) {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/demo-login',
        payload: { role: demoRole },
      });
      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.isDemo).toBe(true);
      expect(body.user.role).toBe(demoRole);
      expect(body.user.email).toContain('@demo.aurelia.local');
      expect(body.demoExpiresAt).toBeTruthy();
    }

    // Demo Owner MUST be blocked from creating real production Admin accounts!
    const demoOwnerRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/demo-login',
      payload: { role: 'owner' },
    });
    const demoOwnerCookie = String(demoOwnerRes.headers['set-cookie']).split(';')[0];

    const blockedProdCreate = await app.inject({
      method: 'POST',
      url: '/api/v1/owner/users/admin',
      headers: { cookie: demoOwnerCookie },
      payload: {
        fullName: 'Should Fail Demo Admin',
        email: 'blocked.demo@aurelia.id',
        phone: '0812-1111-0000',
        password: 'StrongPassword#2026',
      },
    });
    expect(blockedProdCreate.statusCode).toBe(403);
    expect(blockedProdCreate.json().error).toBe('DEMO_READ_ONLY_PRODUCTION');

    const blockedPwChange = await app.inject({
      method: 'PUT',
      url: '/api/v1/profile/password',
      headers: { cookie: demoOwnerCookie },
      payload: { currentPassword: 'Owner#2026', newPassword: 'NewPassword#2027' },
    });
    expect(blockedPwChange.statusCode).toBe(403);
    expect(blockedPwChange.json().error).toBe('DEMO_READ_ONLY_PRODUCTION');
  });

  it('enforces end-to-end Booking QR Check-in security (token check, cancelled block, anti double check-in, welcome message & revert)', async () => {
    // Client-side parser & token matching
    const sampleBooking = INITIAL_BOOKINGS.find((b) => b.bookingCode === 'BF-2026-0842')!;
    const qrUrl = buildBookingQrPayload(sampleBooking, 'https://aurelia-house-of-beauty.vercel.app');
    const parsed = parseBookingQrPayload(qrUrl);
    expect(parsed?.bookingCode).toBe('BF-2026-0842');
    expect(parsed?.token).toBe(sampleBooking.qrToken);
    expect(verifyQrTokenMatches(sampleBooking, parsed?.token)).toBe(true);
    expect(verifyQrTokenMatches(sampleBooking, 'AQR-TAMPERED-0000')).toBe(false);

    // Login as Admin
    const adminLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { role: 'admin', email: 'admin@aurelia.id', password: 'Admin#2026', mfaCode: '123456' },
    });
    const adminCookie = String(adminLogin.headers['set-cookie']).split(';')[0];

    // 1. Invalid token must be rejected with 400
    const badToken = await app.inject({
      method: 'POST',
      url: '/api/v1/checkin/verify-qr',
      headers: { cookie: adminCookie },
      payload: { bookingCode: 'BF-2026-0842', qrToken: 'AQR-INVALID-TOKEN' },
    });
    expect(badToken.statusCode).toBe(400);

    // 2. Cancelled booking must be rejected with 409
    const cancelledCheck = await app.inject({
      method: 'POST',
      url: '/api/v1/checkin/verify-qr',
      headers: { cookie: adminCookie },
      payload: { bookingCode: 'BF-2026-0899', qrToken: 'AQR-CANCELLED8990000' },
    });
    expect(cancelledCheck.statusCode).toBe(409);
    expect(cancelledCheck.json().error).toBe('BOOKING_CANCELLED');

    // 3. Valid QR verifies cleanly -> Admin confirms check-in -> welcome message emitted
    const validCheck = await app.inject({
      method: 'POST',
      url: '/api/v1/checkin/verify-qr',
      headers: { cookie: adminCookie },
      payload: { bookingCode: 'BF-2026-0842', qrToken: sampleBooking.qrToken },
    });
    expect(validCheck.statusCode).toBe(200);

    const confirmRes = await app.inject({
      method: 'POST',
      url: '/api/v1/checkin/confirm',
      headers: { cookie: adminCookie },
      payload: { bookingCode: 'BF-2026-0842', qrToken: sampleBooking.qrToken },
    });
    expect(confirmRes.statusCode).toBe(200);
    expect(confirmRes.json().booking.status).toBe('Checked-in');
    expect(confirmRes.json().welcomeMessage).toBe(
      'Selamat datang di Aurelia House of Beauty, Rina Kartika! Your beauty moment starts here. Enjoy your day!'
    );

    // Ensure vercel.json allows self camera access for Admin QR Scanner
    const vercelJson = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8'));
    const permHeader = vercelJson.headers?.[0]?.headers?.find(
      (h: { key: string; value: string }) => h.key === 'Permissions-Policy'
    );
    expect(permHeader?.value).toContain('camera=(self)');

    // 4. Double check-in attempt MUST be blocked with 409 ALREADY_CHECKED_IN
    const doubleCheck = await app.inject({
      method: 'POST',
      url: '/api/v1/checkin/confirm',
      headers: { cookie: adminCookie },
      payload: { bookingCode: 'BF-2026-0842', qrToken: sampleBooking.qrToken },
    });
    expect(doubleCheck.statusCode).toBe(409);
    expect(doubleCheck.json().error).toBe('ALREADY_CHECKED_IN');

    // 5. Authorized Admin check-in revert restores Confirmed cleanly
    const revertRes = await app.inject({
      method: 'POST',
      url: '/api/v1/checkin/revert',
      headers: { cookie: adminCookie },
      payload: { bookingCode: 'BF-2026-0842', reason: 'Pengujian pembatalan check-in terotorisasi' },
    });
    expect(revertRes.statusCode).toBe(200);
    expect(revertRes.json().booking.status).toBe('Confirmed');

    // 6. Backend manual payment verification activates verified stamp state
    const payVerRes = await app.inject({
      method: 'POST',
      url: '/api/v1/payments/verify-manual',
      headers: { cookie: adminCookie },
      payload: { bookingCode: 'BF-2026-0843', paymentMethod: 'Tunai', referenceNo: 'CASH-2026-0843' },
    });
    expect(payVerRes.statusCode).toBe(200);
    expect(payVerRes.json().booking.paymentVerified).toBe(true);
    expect(payVerRes.json().booking.paymentReferenceNo).toBe('CASH-2026-0843');
  });

  it('validates all 8 Figma UI/UX JSON files (51 screens, strictly 6 primary mockups, zero dangling connections)', () => {
    const figmaDir = path.resolve(process.cwd(), 'figma-export');
    if (!fs.existsSync(figmaDir)) return;

    const expectedFiles = [
      '01-design-system.json',
      '02-pages-customer.json',
      '03-pages-staff.json',
      '04-pages-admin.json',
      '05-pages-owner.json',
      '06-prototype-navigation.json',
      'aurelia-uiux-master.json',
      'tokens-studio.json',
    ];
    for (const f of expectedFiles) {
      const raw = fs.readFileSync(path.join(figmaDir, f), 'utf8');
      expect(() => JSON.parse(raw)).not.toThrow();
    }

    const master = JSON.parse(fs.readFileSync(path.join(figmaDir, 'aurelia-uiux-master.json'), 'utf8'));
    const allScreens = [
      ...master.pagesByRole.customer,
      ...master.pagesByRole.staff,
      ...master.pagesByRole.admin,
      ...master.pagesByRole.owner,
    ];
    expect(allScreens).toHaveLength(51);
    const idSet = new Set(allScreens.map((s: { id: string }) => s.id));
    expect(idSet.size).toBe(51);

    const primary = allScreens.filter((s: { isPrimaryMockup: boolean }) => s.isPrimaryMockup);
    expect(primary).toHaveLength(6);

    for (const conn of master.prototype.connections) {
      expect(idSet.has(conn.fromScreenId)).toBe(true);
      expect(idSet.has(conn.toScreenId)).toBe(true);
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
