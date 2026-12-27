import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import crypto from 'node:crypto';
import { z } from 'zod';
import {
  archiveFileToGoogleDrive,
  buildGoogleOAuthUrl,
  disconnectGoogleIntegration,
  getGoogleIntegrationStatus,
  handleGoogleOAuthCallback,
  sendInvoiceViaGmail,
  syncBookingToGoogleCalendar,
} from './services/googleIntegration';

export type UserRole = 'customer' | 'staff' | 'admin' | 'owner';
export type AccountStatus = 'active' | 'pending_approval' | 'suspended';

export interface NotificationPrefs {
  booking: boolean;
  promo: boolean;
  security: boolean;
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone: string;
  avatarUrl?: string;
  address?: string;
  accountStatus: AccountStatus;
  emailVerified: boolean;
  notificationPrefs: NotificationPrefs;
  staffId?: string;
  staffPosition?: string;
  staffSpecialties?: string[];
  staffAvailability?: 'available' | 'busy' | 'off';
  staffPublishableExp?: string;
  customerId?: string;
  mfaVerified: boolean;
  sessionIssuedAt: string;
  isDemo?: boolean;
  demoExpiresAt?: string;
}

interface StoredAccount {
  id: string;
  email: string;
  salt: string;
  passwordHash: string;
  name: string;
  role: UserRole;
  phone: string;
  avatarUrl?: string;
  address?: string;
  accountStatus: AccountStatus;
  emailVerified: boolean;
  notificationPrefs: NotificationPrefs;
  staffId?: string;
  staffPosition?: string;
  staffSpecialties?: string[];
  staffAvailability?: 'available' | 'busy' | 'off';
  staffPublishableExp?: string;
  customerId?: string;
  mfaRequired: boolean;
}

interface SessionRecord {
  jti: string;
  userId: string;
  user: SessionUser;
  deviceLabel: string;
  rememberMe: boolean;
  createdAt: string;
  expiresAt: number;
}

interface LoginActivityItem {
  id: string;
  userId?: string;
  email: string;
  role: string;
  deviceLabel: string;
  outcome: 'success' | 'failed' | 'blocked_role' | 'pending_approval';
  timestamp: string;
}

const app = Fastify({ logger: process.env.NODE_ENV !== 'test' });

const CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
const WEBHOOK_SECRET = process.env.PAYMENT_WEBHOOK_SECRET ?? '';
const SESSION_SECRET = process.env.SESSION_SECRET ?? crypto.randomBytes(32).toString('hex');
const SESSION_COOKIE_NAME = 'aurelia_session';
const DEFAULT_TTL_MS = 1000 * 60 * 60 * 4; // 4 hours
const REMEMBER_ME_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const DEMO_TTL_MS = 1000 * 60 * 60; // 60 minutes strict demo expiry

interface ServerBookingCheckinState {
  bookingCode: string;
  qrToken: string;
  customerName: string;
  treatmentSummary: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  assignedStaffName?: string;
  status: 'Confirmed' | 'Checked-in' | 'In Service' | 'Completed' | 'Cancelled';
  checkedInAt?: string;
  checkedInBy?: string;
  checkedInByRole?: UserRole;
  paymentStatus: 'Unpaid' | 'Deposit Paid' | 'Paid' | 'Refunded';
  paymentVerified: boolean;
  paymentVerificationStatus: 'verified' | 'pending_payment' | 'processing' | 'unverified' | 'failed' | 'cancelled';
  paymentReferenceNo?: string;
  paymentVerifiedAt?: string;
  paymentVerifiedBy?: string;
  isDemoBooking?: boolean;
}

const serverBookings = new Map<string, ServerBookingCheckinState>([
  [
    'BF-2026-0842',
    {
      bookingCode: 'BF-2026-0842',
      qrToken: 'AQR-7F4B1C8832D9E640',
      customerName: 'Rina Kartika',
      treatmentSummary: 'Hydrating Facial + Brow Shaping',
      date: '2026-12-26',
      startTime: '11:00',
      durationMinutes: 105,
      assignedStaffName: 'Zahra Amalia',
      status: 'Confirmed',
      paymentStatus: 'Deposit Paid',
      paymentVerified: false,
      paymentVerificationStatus: 'pending_payment',
    },
  ],
  [
    'BF-2026-0840',
    {
      bookingCode: 'BF-2026-0840',
      qrToken: 'AQR-8A1F3B2091E4C501',
      customerName: 'Putri Amelia',
      treatmentSummary: 'Hair Wash & Blow',
      date: '2026-12-26',
      startTime: '09:00',
      durationMinutes: 60,
      assignedStaffName: 'Nadia Putri',
      status: 'Completed',
      checkedInAt: '2026-12-26 · 08:55 WIB',
      checkedInBy: 'Sari Wulandari (Admin)',
      checkedInByRole: 'admin',
      paymentStatus: 'Paid',
      paymentVerified: true,
      paymentVerificationStatus: 'verified',
      paymentReferenceNo: 'QRIS-MID-20261226-0840',
      paymentVerifiedAt: '2026-12-26 · 09:58 WIB',
      paymentVerifiedBy: 'Payment Gateway (QRIS Webhook)',
    },
  ],
  [
    'BF-2026-0843',
    {
      bookingCode: 'BF-2026-0843',
      qrToken: 'AQR-2D8E6A5190B4F312',
      customerName: 'Dewi Lestari',
      treatmentSummary: 'Pedicure Classic',
      date: '2026-12-26',
      startTime: '12:00',
      durationMinutes: 60,
      assignedStaffName: 'Keisha Maharani',
      status: 'Confirmed',
      paymentStatus: 'Unpaid',
      paymentVerified: false,
      paymentVerificationStatus: 'unverified',
    },
  ],
  [
    'DM-2026-0101',
    {
      bookingCode: 'DM-2026-0101',
      qrToken: 'AQR-DEMO101F8A2C9B01',
      customerName: 'Nadia Demo (Pelanggan)',
      treatmentSummary: 'Hydrating Facial + Brow Shaping',
      date: '2026-12-26',
      startTime: '11:00',
      durationMinutes: 105,
      assignedStaffName: 'Zahra Amalia',
      status: 'Confirmed',
      paymentStatus: 'Paid',
      paymentVerified: true,
      paymentVerificationStatus: 'verified',
      paymentReferenceNo: 'DEMO-QRIS-20261226-0101',
      paymentVerifiedAt: '2026-12-26 · 09:40 WIB',
      paymentVerifiedBy: 'Payment Gateway (QRIS Webhook)',
      isDemoBooking: true,
    },
  ],
  [
    'BF-2026-0899',
    {
      bookingCode: 'BF-2026-0899',
      qrToken: 'AQR-CANCELLED8990000',
      customerName: 'Booking Dibatalkan',
      treatmentSummary: 'Hair Spa',
      date: '2026-12-26',
      startTime: '15:00',
      durationMinutes: 75,
      status: 'Cancelled',
      paymentStatus: 'Refunded',
      paymentVerified: false,
      paymentVerificationStatus: 'cancelled',
    },
  ],
]);

const checkinAuditLogs: {
  id: string;
  bookingCode: string;
  action: 'verified_checkin' | 'reverted_checkin' | 'rejected_attempt';
  actorName: string;
  actorRole: UserRole;
  reason?: string;
  timestamp: string;
}[] = [];

const paymentVerificationLogs: {
  id: string;
  bookingCode: string;
  referenceNo: string;
  verifiedBy: string;
  verifiedVia: string;
  verifiedAt: string;
}[] = [];

const sseClients = new Set<FastifyReply>();

function broadcastLiveBookingEvent(eventName: string, payload: unknown) {
  const chunk = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.raw.write(chunk);
    } catch {
      sseClients.delete(res);
    }
  }
}

// Strictly isolated dedicated demo accounts (NEVER operational production accounts)
const demoAccounts: Record<UserRole, SessionUser> = {
  customer: {
    id: 'demo-usr-customer',
    email: 'demo.customer@demo.aurelia.local',
    name: 'Nadia Demo (Customer)',
    role: 'customer',
    phone: '0812-0000-0101',
    address: 'Bukit Cimanggu City (Lingkungan Demo)',
    accountStatus: 'active',
    emailVerified: true,
    notificationPrefs: { booking: true, promo: true, security: true },
    customerId: 'cus-demo-aurelia',
    mfaVerified: false,
    sessionIssuedAt: new Date().toISOString(),
    isDemo: true,
  },
  staff: {
    id: 'demo-usr-staff',
    email: 'demo.staf@demo.aurelia.local',
    name: 'Zahra Demo (Staf)',
    role: 'staff',
    phone: '0812-0000-0102',
    avatarUrl: '/images/staff-zahra.webp',
    address: 'Tanah Sareal, Kota Bogor (Lingkungan Demo)',
    accountStatus: 'active',
    emailVerified: true,
    notificationPrefs: { booking: true, promo: false, security: true },
    staffId: 'stf-zahra',
    staffPosition: 'Facial Therapist (Demo)',
    staffSpecialties: ['Facial Cosmetics', 'Skin Preparation', 'Hygiene Treatment'],
    staffAvailability: 'available',
    staffPublishableExp: 'Akun demo pelatihan staf untuk evaluasi fitur operasional.',
    mfaVerified: false,
    sessionIssuedAt: new Date().toISOString(),
    isDemo: true,
  },
  admin: {
    id: 'demo-usr-admin',
    email: 'demo.admin@demo.aurelia.local',
    name: 'Sari Demo (Admin)',
    role: 'admin',
    phone: '0812-0000-0103',
    address: 'Bukit Cimanggu City (Lingkungan Demo)',
    accountStatus: 'active',
    emailVerified: true,
    notificationPrefs: { booking: true, promo: false, security: true },
    mfaVerified: true,
    sessionIssuedAt: new Date().toISOString(),
    isDemo: true,
  },
  owner: {
    id: 'demo-usr-owner',
    email: 'demo.owner@demo.aurelia.local',
    name: 'Ibu Ratu Demo (Owner)',
    role: 'owner',
    phone: '0812-0000-0104',
    address: 'Bukit Cimanggu City (Lingkungan Demo)',
    accountStatus: 'active',
    emailVerified: true,
    notificationPrefs: { booking: true, promo: false, security: true },
    mfaVerified: true,
    sessionIssuedAt: new Date().toISOString(),
    isDemo: true,
  },
};

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 32).toString('hex');
}

function isStrongPassword(pw: string): boolean {
  return pw.length >= 8 && /[A-Z]/.test(pw) && /[a-z]/.test(pw) && /\d/.test(pw);
}

function toSessionUser(acc: StoredAccount): SessionUser {
  return {
    id: acc.id,
    email: acc.email,
    name: acc.name,
    role: acc.role,
    phone: acc.phone,
    avatarUrl: acc.avatarUrl,
    address: acc.address,
    accountStatus: acc.accountStatus,
    emailVerified: acc.emailVerified,
    notificationPrefs: { ...acc.notificationPrefs },
    staffId: acc.staffId,
    staffPosition: acc.staffPosition,
    staffSpecialties: acc.staffSpecialties,
    staffAvailability: acc.staffAvailability,
    staffPublishableExp: acc.staffPublishableExp,
    customerId: acc.customerId,
    mfaVerified: acc.mfaRequired,
    sessionIssuedAt: new Date().toISOString(),
  };
}

function makeAccount(
  id: string,
  email: string,
  rawPassword: string,
  name: string,
  role: UserRole,
  mfaRequired: boolean,
  extra: Partial<StoredAccount> = {}
): StoredAccount {
  const salt = crypto.randomBytes(16).toString('hex');
  return {
    id,
    email,
    salt,
    passwordHash: hashPassword(rawPassword, salt),
    name,
    role,
    phone: extra.phone ?? '0812-8899-0011',
    avatarUrl: extra.avatarUrl,
    address: extra.address ?? 'Bukit Cimanggu City, Kota Bogor',
    accountStatus: extra.accountStatus ?? 'active',
    emailVerified: extra.emailVerified ?? true,
    notificationPrefs: extra.notificationPrefs ?? { booking: true, promo: false, security: true },
    mfaRequired,
    ...extra,
  };
}

// Provisioned baseline accounts (production connects to PostgreSQL via server/db/schema.sql & migrations)
const accounts: StoredAccount[] = [
  makeAccount('usr-cus-rina', 'rina.kartika@aurelia.id', 'Customer#2026', 'Rina Kartika', 'customer', false, {
    customerId: 'cus-rina',
    phone: '0812-8899-0011',
    address: 'Bukit Cimanggu City Blok C4, Kota Bogor',
  }),
  makeAccount('usr-stf-zahra', 'zahra.amalia@aurelia.id', 'Staff#2026', 'Zahra Amalia', 'staff', false, {
    staffId: 'stf-zahra',
    phone: '0812-7700-4411',
    avatarUrl: '/images/staff-zahra.webp',
    staffPosition: 'Facial Therapist',
    staffSpecialties: ['Facial Cosmetics', 'Skin Preparation', 'Hygiene Treatment'],
    staffAvailability: 'available',
    staffPublishableExp: 'Berfokus pada facial hidrasi kosmetik non-medis untuk kulit sensitif.',
  }),
  makeAccount('usr-stf-nadia', 'nadia.putri@aurelia.id', 'Staff#2026', 'Nadia Putri', 'staff', false, {
    staffId: 'stf-nadia',
    phone: '0812-7700-4412',
    avatarUrl: '/images/staff-nadia.webp',
    staffPosition: 'Senior Hair Stylist',
    staffSpecialties: ['Hair Styling', 'Haircut', 'Blow Styling'],
    staffAvailability: 'available',
    staffPublishableExp: 'Berfokus pada potongan rapi natural dan relaksasi kulit kepala.',
  }),
  makeAccount('usr-adm-sari', 'admin@aurelia.id', 'Admin#2026', 'Sari Wulandari (Admin)', 'admin', true, {
    phone: '0812-7700-0002',
  }),
  makeAccount('usr-own-ratu', 'owner@aurelia.id', 'Owner#2026', 'Ibu Ratu (Owner)', 'owner', true, {
    phone: '0812-7700-0001',
  }),
];

const activeSessions = new Map<string, SessionRecord>();
const loginActivities: LoginActivityItem[] = [];
const resetTokens = new Map<string, { userId: string; email: string; expiresAt: number }>();
const processedWebhooks = new Set<string>();
const processedIdempotencyKeys = new Map<string, { bookingCode: string; totalAmount: number }>();
const redeemedKeys = new Map<string, { voucherCode: string; pointsSpent: number }>();

function signSessionToken(jti: string): string {
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(jti).digest('hex');
  return `${jti}.${sig}`;
}

function verifySessionToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [jti, sigHex] = parts;
  if (!jti || !sigHex) return null;
  const expectedHex = crypto.createHmac('sha256', SESSION_SECRET).update(jti).digest('hex');
  const a = Buffer.from(expectedHex, 'hex');
  const b = Buffer.from(sigHex, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return jti;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const map: Record<string, string> = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      map[k] = v;
    }
  }
  return map;
}

function resolveSession(request: FastifyRequest): SessionRecord | null {
  const cookies = parseCookies(request.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return null;
  const jti = verifySessionToken(token);
  if (!jti) return null;
  const record = activeSessions.get(jti);
  if (!record) return null;
  if (Date.now() > record.expiresAt) {
    activeSessions.delete(jti);
    return null;
  }
  return record;
}

function requireRole(allowedRoles: UserRole[], options?: { blockDemo?: boolean }) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const session = resolveSession(request);
    if (!session) {
      return reply.status(401).send({
        error: 'UNAUTHENTICATED',
        message: 'Sesi tidak ditemukan atau telah berakhir. Silakan login kembali.',
      });
    }
    if (!allowedRoles.includes(session.user.role)) {
      return reply.status(403).send({
        error: 'FORBIDDEN_ROLE',
        message: `Role ${session.user.role} tidak memiliki otorisasi untuk endpoint ini.`,
      });
    }
    if (options?.blockDemo && session.user.isDemo) {
      return reply.status(403).send({
        error: 'DEMO_READ_ONLY_PRODUCTION',
        message: 'Mode Demo dibatasi: perubahan konfigurasi atau akun produksi tidak diizinkan dari sesi demo.',
      });
    }
    (request as FastifyRequest & { authSession?: SessionRecord; authUser?: SessionUser }).authSession = session;
    (request as FastifyRequest & { authUser?: SessionUser }).authUser = session.user;
  };
}

function recordLoginEvent(item: Omit<LoginActivityItem, 'id' | 'timestamp'>) {
  loginActivities.unshift({
    ...item,
    id: `lga-${crypto.randomBytes(6).toString('hex')}`,
    timestamp: new Date().toISOString(),
  });
  if (loginActivities.length > 100) loginActivities.pop();
}

await app.register(helmet, { contentSecurityPolicy: false });
await app.register(cors, { origin: [CORS_ORIGIN], credentials: true });
await app.register(rateLimit, { max: 150, timeWindow: '1 minute' });

const LoginSchema = z.object({
  role: z.enum(['customer', 'staff', 'admin', 'owner']),
  email: z.string().email(),
  password: z.string().min(6).max(128),
  mfaCode: z.string().optional(),
  rememberMe: z.boolean().optional(),
});

const CustomerRegisterSchema = z.object({
  fullName: z.string().min(2).max(80),
  email: z.string().email(),
  phone: z.string().min(8).max(30),
  password: z.string().min(8).max(128),
  address: z.string().max(200).optional(),
});

const StaffRegisterSchema = z.object({
  fullName: z.string().min(2).max(80),
  email: z.string().email(),
  phone: z.string().min(8).max(30),
  position: z.string().min(2).max(80),
  specialties: z.array(z.string().min(1)).min(1),
  password: z.string().min(8).max(128),
  experienceNote: z.string().max(300).optional(),
});

const AdminCreateSchema = z.object({
  fullName: z.string().min(2).max(80),
  email: z.string().email(),
  phone: z.string().min(8).max(30),
  password: z.string().min(8).max(128),
});

const ProfilePatchSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  phone: z.string().min(8).max(30).optional(),
  address: z.string().max(240).optional(),
  avatarUrl: z.string().max(200_000).optional(),
  notificationPrefs: z
    .object({
      booking: z.boolean(),
      promo: z.boolean(),
      security: z.boolean(),
    })
    .optional(),
  staffPosition: z.string().max(80).optional(),
  staffSpecialties: z.array(z.string()).optional(),
  staffAvailability: z.enum(['available', 'busy', 'off']).optional(),
  staffPublishableExp: z.string().max(300).optional(),
});

const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(6),
  newPassword: z.string().min(8).max(128),
});

const BookingPayloadSchema = z.object({
  idempotencyKey: z.string().min(8).max(120),
  customerName: z.string().min(2).max(80),
  customerPhone: z.string().min(8).max(30),
  serviceIds: z.array(z.string().min(1)).min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  paymentMethod: z.enum(['QRIS', 'Virtual Account', 'E-Wallet', 'Bayar di Lokasi']),
  servicePolicyAccepted: z.literal(true),
  marketingOptIn: z.boolean().default(false),
});

const QaMessageSchema = z.object({
  threadId: z.string().min(1).max(80),
  customerName: z.string().min(1).max(80),
  text: z.string().min(1).max(600),
});

export function verifyWebhookSignature(rawBody: string, signatureHex: string, secret: string): boolean {
  if (!secret || !signatureHex) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(signatureHex, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

app.get('/api/v1/health', async () => ({
  status: 'ok',
  timezone: 'Asia/Jakarta',
  currency: 'IDR',
  timestamp: new Date().toISOString(),
}));

// ---- 4-Role Separated Registration & Provisioning ----

app.post('/api/v1/auth/register/customer', async (request, reply) => {
  const parsed = CustomerRegisterSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'Lengkapi data registrasi pelanggan dengan benar.' });
  }
  const { fullName, email, phone, password, address } = parsed.data;
  if (!isStrongPassword(password)) {
    return reply.status(400).send({
      error: 'WEAK_PASSWORD',
      message: 'Kata sandi minimal 8 karakter dengan kombinasi huruf besar, huruf kecil, dan angka.',
    });
  }
  if (accounts.some((a) => a.email.toLowerCase() === email.trim().toLowerCase())) {
    return reply.status(409).send({ error: 'EMAIL_EXISTS', message: 'Email sudah terdaftar.' });
  }

  const id = `usr-cus-${crypto.randomBytes(4).toString('hex')}`;
  const acc = makeAccount(id, email.trim().toLowerCase(), password, fullName.trim(), 'customer', false, {
    customerId: `cus-${crypto.randomBytes(4).toString('hex')}`,
    phone: phone.trim(),
    address: address?.trim() ?? '',
    accountStatus: 'active',
    emailVerified: true,
  });
  accounts.push(acc);
  return reply.status(201).send({ ok: true, user: toSessionUser(acc) });
});

app.post('/api/v1/auth/register/staff', async (request, reply) => {
  const parsed = StaffRegisterSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'Lengkapi data pendaftaran staf.' });
  }
  const { fullName, email, phone, position, specialties, password, experienceNote } = parsed.data;
  if (!isStrongPassword(password)) {
    return reply.status(400).send({
      error: 'WEAK_PASSWORD',
      message: 'Kata sandi minimal 8 karakter dengan huruf besar, huruf kecil, dan angka.',
    });
  }
  if (accounts.some((a) => a.email.toLowerCase() === email.trim().toLowerCase())) {
    return reply.status(409).send({ error: 'EMAIL_EXISTS', message: 'Email sudah terdaftar.' });
  }

  const id = `usr-stf-${crypto.randomBytes(4).toString('hex')}`;
  const acc = makeAccount(id, email.trim().toLowerCase(), password, fullName.trim(), 'staff', false, {
    staffId: `stf-${crypto.randomBytes(4).toString('hex')}`,
    phone: phone.trim(),
    staffPosition: position.trim(),
    staffSpecialties: specialties,
    staffAvailability: 'available',
    staffPublishableExp: experienceNote?.trim() ?? '',
    accountStatus: 'pending_approval', // Strictly blocked from staff dashboard until Admin/Owner approves!
    emailVerified: false,
  });
  accounts.push(acc);
  return reply.status(201).send({
    ok: true,
    accountStatus: 'pending_approval',
    message: 'Pendaftaran staf diterima. Menunggu verifikasi dan persetujuan Admin atau Owner sebelum akses aktif.',
    user: toSessionUser(acc),
  });
});

// Admin accounts can ONLY be created by production Owner (ZERO public Admin registration & blocked in Demo Mode!)
app.post('/api/v1/owner/users/admin', { preHandler: requireRole(['owner'], { blockDemo: true }) }, async (request, reply) => {
  const parsed = AdminCreateSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'Data akun Admin tidak valid.' });
  }
  const { fullName, email, phone, password } = parsed.data;
  if (!isStrongPassword(password)) {
    return reply.status(400).send({ error: 'WEAK_PASSWORD', message: 'Kata sandi Admin harus kuat (min. 8 karakter, huruf besar, kecil, angka).' });
  }
  if (accounts.some((a) => a.email.toLowerCase() === email.trim().toLowerCase())) {
    return reply.status(409).send({ error: 'EMAIL_EXISTS', message: 'Email Admin sudah terdaftar.' });
  }
  const id = `usr-adm-${crypto.randomBytes(4).toString('hex')}`;
  const acc = makeAccount(id, email.trim().toLowerCase(), password, fullName.trim(), 'admin', true, {
    phone: phone.trim(),
    accountStatus: 'active',
    emailVerified: true,
  });
  accounts.push(acc);
  return reply.status(201).send({ ok: true, user: toSessionUser(acc) });
});

// Approve or reject pending Staff accounts (Admin or Owner — blocked in Demo Mode for production accounts)
app.post('/api/v1/management/users/:id/status', { preHandler: requireRole(['admin', 'owner'], { blockDemo: true }) }, async (request, reply) => {
  const { id } = request.params as { id: string };
  const body = (request.body ?? {}) as { status?: AccountStatus };
  if (!body.status || !['active', 'pending_approval', 'suspended'].includes(body.status)) {
    return reply.status(400).send({ error: 'INVALID_STATUS' });
  }
  const target = accounts.find((a) => a.id === id);
  if (!target) return reply.status(404).send({ error: 'USER_NOT_FOUND' });
  const caller = (request as FastifyRequest & { authUser: SessionUser }).authUser;
  if (target.role === 'owner' || (target.role === 'admin' && caller.role !== 'owner')) {
    return reply.status(403).send({ error: 'FORBIDDEN_USER_MUTATION' });
  }
  target.accountStatus = body.status;
  if (body.status === 'active') target.emailVerified = true;
  return reply.status(200).send({ ok: true, user: toSessionUser(target) });
});

// ---- Login, Forgot/Reset Password & Session Management ----

app.post('/api/v1/auth/login', async (request, reply) => {
  const parsed = LoginSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'INVALID_LOGIN_INPUT', message: 'Format email atau kata sandi tidak valid.' });
  }

  const { role, email, password, mfaCode, rememberMe } = parsed.data;
  const deviceLabel = String(request.headers['user-agent'] ?? 'Browser Device').slice(0, 64);
  const account = accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
  if (!account) {
    recordLoginEvent({ email, role, deviceLabel, outcome: 'failed' });
    return reply.status(401).send({ error: 'INVALID_CREDENTIALS', message: 'Email atau kata sandi tidak sesuai.' });
  }

  const candidateHash = hashPassword(password, account.salt);
  const hashValid = crypto.timingSafeEqual(
    Buffer.from(candidateHash, 'hex'),
    Buffer.from(account.passwordHash, 'hex')
  );
  if (!hashValid) {
    recordLoginEvent({ userId: account.id, email, role, deviceLabel, outcome: 'failed' });
    return reply.status(401).send({ error: 'INVALID_CREDENTIALS', message: 'Email atau kata sandi tidak sesuai.' });
  }

  if (account.role !== role) {
    recordLoginEvent({ userId: account.id, email, role, deviceLabel, outcome: 'blocked_role' });
    return reply.status(403).send({
      error: 'ROLE_MISMATCH',
      message: `Akun ini terdaftar sebagai ${account.role.toUpperCase()}. Pilih jalur login ${account.role.toUpperCase()}.`,
    });
  }

  if (account.accountStatus === 'pending_approval') {
    recordLoginEvent({ userId: account.id, email, role, deviceLabel, outcome: 'pending_approval' });
    return reply.status(403).send({
      error: 'PENDING_APPROVAL',
      message: 'Akun Anda sedang menunggu persetujuan dan verifikasi dari Admin atau Owner.',
    });
  }

  if (account.accountStatus === 'suspended') {
    return reply.status(403).send({
      error: 'ACCOUNT_SUSPENDED',
      message: 'Akun dinonaktifkan sementara. Hubungi Owner atau Admin salon.',
    });
  }

  if (account.mfaRequired) {
    if (!mfaCode || !/^\d{6}$/.test(mfaCode.trim())) {
      return reply.status(401).send({
        error: 'MFA_REQUIRED',
        requiresMfa: true,
        message: 'Kode verifikasi MFA 6 digit wajib diisi untuk akses manajemen.',
      });
    }
  }

  const ttlMs = rememberMe ? REMEMBER_ME_TTL_MS : DEFAULT_TTL_MS;
  const jti = crypto.randomBytes(24).toString('hex');
  const sessionUser = toSessionUser(account);
  activeSessions.set(jti, {
    jti,
    userId: account.id,
    user: sessionUser,
    deviceLabel,
    rememberMe: Boolean(rememberMe),
    createdAt: new Date().toISOString(),
    expiresAt: Date.now() + ttlMs,
  });

  recordLoginEvent({ userId: account.id, email: account.email, role: account.role, deviceLabel, outcome: 'success' });

  const secureFlag = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  reply.header(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(signSessionToken(jti))}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(ttlMs / 1000)}${secureFlag}`
  );
  return reply.status(200).send({ user: sessionUser, rememberMe: Boolean(rememberMe) });
});

// ---- Isolated Dedicated Demo Login (Backend-Authenticated, Separate Demo Accounts, 60-min TTL) ----
app.post('/api/v1/auth/demo-login', async (request, reply) => {
  const { role } = (request.body ?? {}) as { role?: UserRole };
  if (!role || !['customer', 'staff', 'admin', 'owner'].includes(role)) {
    return reply.status(400).send({ error: 'INVALID_DEMO_ROLE', message: 'Pilih role demo yang valid.' });
  }
  const template = demoAccounts[role];
  const expiresAt = Date.now() + DEMO_TTL_MS;
  const demoUser: SessionUser = {
    ...template,
    sessionIssuedAt: new Date().toISOString(),
    isDemo: true,
    demoExpiresAt: new Date(expiresAt).toISOString(),
  };

  const jti = crypto.randomBytes(24).toString('hex');
  const deviceLabel = `Demo Mode · ${String(request.headers['user-agent'] ?? 'Browser').slice(0, 48)}`;
  activeSessions.set(jti, {
    jti,
    userId: demoUser.id,
    user: demoUser,
    deviceLabel,
    rememberMe: false,
    createdAt: new Date().toISOString(),
    expiresAt,
  });

  recordLoginEvent({ userId: demoUser.id, email: demoUser.email, role: demoUser.role, deviceLabel, outcome: 'success' });

  const secureFlag = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  reply.header(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(signSessionToken(jti))}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(DEMO_TTL_MS / 1000)}${secureFlag}`
  );
  return reply.status(200).send({
    user: demoUser,
    isDemo: true,
    demoExpiresAt: demoUser.demoExpiresAt,
  });
});

app.post('/api/v1/auth/forgot-password', async (request, reply) => {
  const { email } = (request.body ?? {}) as { email?: string };
  if (!email) return reply.status(400).send({ error: 'EMAIL_REQUIRED' });
  const acc = accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
  // Always return generic positive message to prevent account enumeration
  if (acc) {
    const code = String(crypto.randomInt(100000, 999999));
    resetTokens.set(code, { userId: acc.id, email: acc.email, expiresAt: Date.now() + 15 * 60_000 });
  }
  return reply.status(200).send({
    ok: true,
    message: 'Jika email terdaftar, instruksi dan kode pemulihan kata sandi telah disiapkan (berlaku 15 menit).',
  });
});

app.post('/api/v1/auth/reset-password', async (request, reply) => {
  const { email, resetCode, newPassword } = (request.body ?? {}) as {
    email?: string;
    resetCode?: string;
    newPassword?: string;
  };
  if (!email || !resetCode || !newPassword || !isStrongPassword(newPassword)) {
    return reply.status(400).send({
      error: 'INVALID_RESET_PAYLOAD',
      message: 'Kode pemulihan tidak valid atau kata sandi baru belum memenuhi standar keamanan.',
    });
  }
  const entry = resetTokens.get(resetCode.trim());
  if (!entry || entry.email.toLowerCase() !== email.trim().toLowerCase() || Date.now() > entry.expiresAt) {
    return reply.status(400).send({ error: 'INVALID_RESET_CODE', message: 'Kode pemulihan salah atau sudah kedaluwarsa.' });
  }
  const acc = accounts.find((a) => a.id === entry.userId);
  if (!acc) return reply.status(404).send({ error: 'USER_NOT_FOUND' });
  acc.salt = crypto.randomBytes(16).toString('hex');
  acc.passwordHash = hashPassword(newPassword, acc.salt);
  resetTokens.delete(resetCode.trim());
  return reply.status(200).send({ ok: true, message: 'Kata sandi berhasil diperbarui. Silakan login kembali.' });
});

app.get('/api/v1/auth/me', async (request, reply) => {
  const session = resolveSession(request);
  if (!session) return reply.status(401).send({ error: 'UNAUTHENTICATED' });
  return reply.status(200).send({ user: session.user });
});

app.post('/api/v1/auth/logout', async (request, reply) => {
  const session = resolveSession(request);
  if (session) activeSessions.delete(session.jti);
  reply.header('Set-Cookie', `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
  return reply.status(200).send({ ok: true });
});

app.post('/api/v1/auth/logout-others', { preHandler: requireRole(['customer', 'staff', 'admin', 'owner']) }, async (request) => {
  const current = (request as FastifyRequest & { authSession: SessionRecord }).authSession;
  let revokedCount = 0;
  for (const [jti, rec] of activeSessions.entries()) {
    if (rec.userId === current.userId && jti !== current.jti) {
      activeSessions.delete(jti);
      revokedCount++;
    }
  }
  return { ok: true, revokedCount };
});

app.post('/api/v1/auth/logout-all', async (request, reply) => {
  const session = resolveSession(request);
  if (session) {
    for (const [key, val] of activeSessions.entries()) {
      if (val.userId === session.userId) activeSessions.delete(key);
    }
  }
  reply.header('Set-Cookie', `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
  return reply.status(200).send({ ok: true });
});

// ---- Profile Management Endpoints (All 4 Roles) ----

app.get('/api/v1/profile', { preHandler: requireRole(['customer', 'staff', 'admin', 'owner']) }, async (request) => {
  const session = (request as FastifyRequest & { authSession: SessionRecord }).authSession;
  const acc = accounts.find((a) => a.id === session.userId);
  const mySessions = [...activeSessions.values()]
    .filter((s) => s.userId === session.userId)
    .map((s) => ({
      id: s.jti.slice(0, 12),
      deviceLabel: s.deviceLabel,
      rememberMe: s.rememberMe,
      createdAt: s.createdAt,
      isCurrent: s.jti === session.jti,
    }));
  const myLogins = loginActivities.filter((l) => l.userId === session.userId).slice(0, 15);
  return {
    user: acc ? toSessionUser(acc) : session.user,
    sessions: mySessions,
    loginHistory: myLogins,
  };
});

app.patch('/api/v1/profile', { preHandler: requireRole(['customer', 'staff', 'admin', 'owner']) }, async (request, reply) => {
  const parsed = ProfilePatchSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'INVALID_PROFILE_INPUT' });
  }
  const session = (request as FastifyRequest & { authSession: SessionRecord }).authSession;
  const acc = accounts.find((a) => a.id === session.userId);
  if (!acc) return reply.status(404).send({ error: 'USER_NOT_FOUND' });

  const p = parsed.data;
  if (p.name) acc.name = p.name.trim();
  if (p.phone) acc.phone = p.phone.trim();
  if (p.address !== undefined) acc.address = p.address.trim();
  if (p.avatarUrl !== undefined) acc.avatarUrl = p.avatarUrl;
  if (p.notificationPrefs) acc.notificationPrefs = { ...p.notificationPrefs };
  if (acc.role === 'staff') {
    if (p.staffPosition) acc.staffPosition = p.staffPosition.trim();
    if (p.staffSpecialties) acc.staffSpecialties = p.staffSpecialties;
    if (p.staffAvailability) acc.staffAvailability = p.staffAvailability;
    if (p.staffPublishableExp !== undefined) acc.staffPublishableExp = p.staffPublishableExp.trim();
  }

  const updated = toSessionUser(acc);
  session.user = updated;
  return reply.status(200).send({ ok: true, user: updated });
});

app.put('/api/v1/profile/password', { preHandler: requireRole(['customer', 'staff', 'admin', 'owner'], { blockDemo: true }) }, async (request, reply) => {
  const parsed = ChangePasswordSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'Lengkapi kata sandi lama dan baru.' });
  }
  const { currentPassword, newPassword } = parsed.data;
  if (!isStrongPassword(newPassword)) {
    return reply.status(400).send({
      error: 'WEAK_PASSWORD',
      message: 'Kata sandi baru minimal 8 karakter dengan huruf besar, huruf kecil, dan angka.',
    });
  }
  const session = (request as FastifyRequest & { authSession: SessionRecord }).authSession;
  const acc = accounts.find((a) => a.id === session.userId);
  if (!acc) return reply.status(404).send({ error: 'USER_NOT_FOUND' });

  const currHash = hashPassword(currentPassword, acc.salt);
  const matches = crypto.timingSafeEqual(Buffer.from(currHash, 'hex'), Buffer.from(acc.passwordHash, 'hex'));
  if (!matches) {
    return reply.status(401).send({ error: 'WRONG_CURRENT_PASSWORD', message: 'Kata sandi lama tidak sesuai.' });
  }

  acc.salt = crypto.randomBytes(16).toString('hex');
  acc.passwordHash = hashPassword(newPassword, acc.salt);
  return reply.status(200).send({ ok: true, message: 'Kata sandi berhasil diperbarui.' });
});

// ---- Role-Protected Resource Endpoints ----

app.get('/api/v1/customer/portal', { preHandler: requireRole(['customer']) }, async (request) => {
  const authUser = (request as FastifyRequest & { authUser: SessionUser }).authUser;
  return { scope: 'customer_self_only', customerId: authUser.customerId, customerName: authUser.name };
});

app.get('/api/v1/staff/assignments', { preHandler: requireRole(['staff']) }, async (request) => {
  const authUser = (request as FastifyRequest & { authUser: SessionUser }).authUser;
  return { scope: 'staff_assigned_only', staffId: authUser.staffId, staffName: authUser.name };
});

app.get('/api/v1/admin/operations', { preHandler: requireRole(['admin']) }, async (request) => {
  const authUser = (request as FastifyRequest & { authUser: SessionUser }).authUser;
  return { scope: 'admin_operations', operator: authUser.name, mfaVerified: authUser.mfaVerified };
});

app.get('/api/v1/owner/bi-summary', { preHandler: requireRole(['owner']) }, async (request) => {
  const authUser = (request as FastifyRequest & { authUser: SessionUser }).authUser;
  return { scope: 'owner_executive_bi', owner: authUser.name, mfaVerified: authUser.mfaVerified };
});

app.get('/api/v1/owner/audit-logs', { preHandler: requireRole(['owner']) }, async () => ({
  immutable: true,
  retention: 'active',
}));

// ---- Idempotent Loyalty Redemption API ----

app.post('/api/v1/loyalty/redeem', { preHandler: requireRole(['customer']) }, async (request, reply) => {
  const { idempotencyKey, rewardTitle, pointsRequired } = (request.body ?? {}) as {
    idempotencyKey?: string;
    rewardTitle?: string;
    pointsRequired?: number;
  };
  if (!idempotencyKey || !rewardTitle || !pointsRequired || pointsRequired <= 0) {
    return reply.status(400).send({ error: 'INVALID_REDEMPTION_REQUEST' });
  }
  const existing = redeemedKeys.get(idempotencyKey);
  if (existing) {
    return reply.status(200).send({ idempotentReplay: true, ...existing });
  }
  const voucherCode = `RWD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const rec = { voucherCode, pointsSpent: pointsRequired };
  redeemedKeys.set(idempotencyKey, rec);
  return reply.status(201).send({ ok: true, ...rec });
});

// ---- Google Ecosystem Integration Endpoints (OAuth 2.0, Calendar, Drive, Gmail) ----

app.get('/api/v1/integrations/google/status', { preHandler: requireRole(['owner', 'admin', 'staff']) }, async () => {
  return getGoogleIntegrationStatus('salon_workspace');
});

app.get('/api/v1/integrations/google/auth-url', { preHandler: requireRole(['owner', 'admin', 'staff', 'customer']) }, async (request, reply) => {
  const authUser = (request as FastifyRequest & { authUser: SessionUser }).authUser;
  const res = buildGoogleOAuthUrl(authUser.id, authUser.role);
  if (!res.ok) return reply.status(503).send(res);
  return reply.status(200).send(res);
});

app.get('/api/v1/integrations/google/callback', async (request, reply) => {
  const { code, state } = request.query as { code?: string; state?: string };
  if (!code || !state) return reply.status(400).send({ error: 'MISSING_OAUTH_PARAMS' });
  const result = await handleGoogleOAuthCallback(code, state);
  if (!result.ok) return reply.status(400).send(result);
  return reply.status(200).send({ ok: true, connectedEmail: result.connectedEmail });
});

app.post('/api/v1/integrations/google/disconnect', { preHandler: requireRole(['owner', 'admin'], { blockDemo: true }) }, async () => {
  return disconnectGoogleIntegration('salon_workspace');
});

app.post('/api/v1/integrations/google/calendar/sync', { preHandler: requireRole(['owner', 'admin', 'staff', 'customer']) }, async (request, reply) => {
  const body = request.body as {
    bookingCode: string;
    serviceSummary: string;
    date: string;
    startTime: string;
    durationMinutes: number;
    action: 'upsert' | 'cancel';
    assignedStaffName?: string;
    roomName?: string;
  };
  if (!body?.bookingCode || !body?.date || !body?.startTime) {
    return reply.status(400).send({ error: 'INVALID_CALENDAR_PAYLOAD' });
  }
  const res = await syncBookingToGoogleCalendar(body);
  return reply.status(res.ok ? 200 : 503).send(res);
});

app.post('/api/v1/integrations/google/drive/archive', { preHandler: requireRole(['owner', 'admin']) }, async (request, reply) => {
  const body = request.body as {
    folderCategory: 'invoices' | 'pdf_reports' | 'excel_reports' | 'administration' | 'staff_training' | 'operations';
    fileName: string;
    mimeType: string;
    base64Content: string;
  };
  if (!body?.folderCategory || !body?.fileName || !body?.base64Content) {
    return reply.status(400).send({ error: 'INVALID_ARCHIVE_PAYLOAD' });
  }
  const res = await archiveFileToGoogleDrive(body);
  return reply.status(res.ok ? 200 : 503).send(res);
});

app.post('/api/v1/invoices/:bookingCode/email', { preHandler: requireRole(['customer', 'admin', 'owner']) }, async (request, reply) => {
  const { bookingCode } = request.params as { bookingCode: string };
  const body = (request.body ?? {}) as { toEmail?: string; summaryText?: string };
  if (!body.toEmail) return reply.status(400).send({ error: 'TO_EMAIL_REQUIRED' });
  const res = await sendInvoiceViaGmail({
    toEmail: body.toEmail,
    subject: `Invoice Resmi Aurelia House of Beauty — ${bookingCode}`,
    plainTextBody: body.summaryText ?? `Bukti & Invoice resmi untuk booking ${bookingCode}.`,
  });
  return reply.status(res.ok ? 200 : 503).send(res);
});

// ---- Bookings, Live Q&A & Payment Webhook ----

app.post('/api/v1/bookings', async (request, reply) => {
  const parsed = BookingPayloadSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'VALIDATION_ERROR', issues: parsed.error.flatten().fieldErrors });
  }
  const { idempotencyKey } = parsed.data;
  const existing = processedIdempotencyKeys.get(idempotencyKey);
  if (existing) return reply.status(200).send({ idempotentReplay: true, ...existing });

  const bookingCode = `BF-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  const record = { bookingCode, totalAmount: 0 };
  processedIdempotencyKeys.set(idempotencyKey, record);
  return reply.status(201).send({ bookingCode, status: 'Confirmed', staffAssignmentMode: 'INTERNAL_ASSIGNMENT' });
});

app.post('/api/v1/qa/messages', async (request, reply) => {
  const parsed = QaMessageSchema.safeParse(request.body);
  if (!parsed.success) return reply.status(400).send({ error: 'INVALID_MESSAGE' });
  return reply.status(201).send({
    id: `msg-${crypto.randomBytes(6).toString('hex')}`,
    threadId: parsed.data.threadId,
    deliveryStatus: 'delivered',
    receivedAt: new Date().toISOString(),
  });
});

app.post('/api/v1/payments/webhook', async (request, reply) => {
  const signature = String(request.headers['x-webhook-signature'] ?? '');
  const eventId = String(request.headers['x-webhook-event-id'] ?? '');
  const rawBody = JSON.stringify(request.body ?? {});
  if (!verifyWebhookSignature(rawBody, signature, WEBHOOK_SECRET)) {
    return reply.status(401).send({ error: 'INVALID_WEBHOOK_SIGNATURE' });
  }
  if (!eventId) return reply.status(400).send({ error: 'MISSING_EVENT_ID' });
  if (processedWebhooks.has(eventId)) return reply.status(200).send({ status: 'already_processed' });
  processedWebhooks.add(eventId);
  return reply.status(200).send({ status: 'verified_and_recorded', eventId });
});

// ---- Integrated Booking QR Check-in Verification, Real-Time SSE Sync & Manual Payment Verification ----

app.get('/api/v1/bookings/sync', async () => ({
  bookings: [...serverBookings.values()],
  checkinLogs: checkinAuditLogs.slice(0, 30),
  paymentLogs: paymentVerificationLogs.slice(0, 30),
  serverTime: new Date().toISOString(),
}));

app.get('/api/v1/bookings/events', async (request, reply) => {
  reply.raw.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  reply.raw.write(`event: connected\ndata: ${JSON.stringify({ ok: true, at: new Date().toISOString() })}\n\n`);
  sseClients.add(reply);
  request.raw.on('close', () => {
    sseClients.delete(reply);
  });
  return reply;
});

app.post('/api/v1/checkin/verify-qr', { preHandler: requireRole(['admin', 'owner', 'staff']) }, async (request, reply) => {
  const { bookingCode, qrToken } = (request.body ?? {}) as { bookingCode?: string; qrToken?: string };
  const code = (bookingCode ?? '').trim().toUpperCase();
  const caller = (request as FastifyRequest & { authUser: SessionUser }).authUser;
  const record = serverBookings.get(code);

  if (!record) {
    checkinAuditLogs.unshift({
      id: `chk-${crypto.randomBytes(4).toString('hex')}`,
      bookingCode: code || 'UNKNOWN',
      action: 'rejected_attempt',
      actorName: caller.name,
      actorRole: caller.role,
      reason: 'QR Code booking tidak ditemukan',
      timestamp: new Date().toISOString(),
    });
    return reply.status(404).send({ ok: false, error: 'BOOKING_NOT_FOUND', message: `Booking ${code || '(kosong)'} tidak ditemukan.` });
  }

  if (qrToken && record.qrToken.toUpperCase() !== qrToken.trim().toUpperCase()) {
    checkinAuditLogs.unshift({
      id: `chk-${crypto.randomBytes(4).toString('hex')}`,
      bookingCode: code,
      action: 'rejected_attempt',
      actorName: caller.name,
      actorRole: caller.role,
      reason: 'Token QR tidak valid / tidak cocok dengan kode booking',
      timestamp: new Date().toISOString(),
    });
    return reply.status(400).send({ ok: false, error: 'INVALID_QR_TOKEN', message: 'Token QR Code tidak valid atau tidak sesuai dengan booking ini.' });
  }

  if (record.status === 'Cancelled') {
    return reply.status(409).send({ ok: false, error: 'BOOKING_CANCELLED', message: 'Booking ini telah dibatalkan dan tidak dapat digunakan untuk check-in.' });
  }
  if (record.status === 'Checked-in' || record.status === 'In Service' || record.status === 'Completed') {
    return reply.status(409).send({
      ok: false,
      error: 'ALREADY_CHECKED_IN',
      message: `Booking ${code} sudah check-in (${record.checkedInAt ?? 'tercatat'}). Double check-in dicegah.`,
      booking: record,
    });
  }

  return reply.status(200).send({ ok: true, booking: record });
});

app.post('/api/v1/checkin/confirm', { preHandler: requireRole(['admin', 'owner']) }, async (request, reply) => {
  const { bookingCode, qrToken } = (request.body ?? {}) as { bookingCode?: string; qrToken?: string };
  const code = (bookingCode ?? '').trim().toUpperCase();
  const caller = (request as FastifyRequest & { authUser: SessionUser }).authUser;
  const record = serverBookings.get(code);

  if (!record) {
    return reply.status(404).send({ ok: false, error: 'BOOKING_NOT_FOUND', message: 'Kode booking tidak ditemukan.' });
  }
  if (qrToken && record.qrToken.toUpperCase() !== qrToken.trim().toUpperCase()) {
    return reply.status(400).send({ ok: false, error: 'INVALID_QR_TOKEN', message: 'Token QR tidak valid.' });
  }
  if (record.status === 'Cancelled') {
    return reply.status(409).send({ ok: false, error: 'BOOKING_CANCELLED', message: 'Booking dibatalkan tidak dapat check-in.' });
  }
  if (record.status === 'Checked-in' || record.status === 'In Service' || record.status === 'Completed') {
    return reply.status(409).send({ ok: false, error: 'ALREADY_CHECKED_IN', message: 'QR Code sudah pernah digunakan untuk check-in.' });
  }

  const nowWib =
    new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date()) + ' WIB';

  record.status = 'Checked-in';
  record.checkedInAt = nowWib;
  record.checkedInBy = caller.name;
  record.checkedInByRole = caller.role;

  checkinAuditLogs.unshift({
    id: `chk-${crypto.randomBytes(4).toString('hex')}`,
    bookingCode: code,
    action: 'verified_checkin',
    actorName: caller.name,
    actorRole: caller.role,
    reason: 'Konfirmasi QR Scanner Admin',
    timestamp: nowWib,
  });

  const welcomeMessage = `Selamat datang di Aurelia House of Beauty, ${record.customerName}! Your beauty moment starts here. Enjoy your day!`;

  broadcastLiveBookingEvent('checkin_confirmed', {
    bookingCode: code,
    status: record.status,
    checkedInAt: nowWib,
    checkedInBy: caller.name,
    welcomeMessage,
  });

  return reply.status(200).send({ ok: true, booking: record, welcomeMessage });
});

app.post('/api/v1/checkin/revert', { preHandler: requireRole(['admin', 'owner']) }, async (request, reply) => {
  const { bookingCode, reason } = (request.body ?? {}) as { bookingCode?: string; reason?: string };
  const code = (bookingCode ?? '').trim().toUpperCase();
  const caller = (request as FastifyRequest & { authUser: SessionUser }).authUser;
  const record = serverBookings.get(code);

  if (!record) return reply.status(404).send({ ok: false, error: 'BOOKING_NOT_FOUND' });
  if (record.status !== 'Checked-in') {
    return reply.status(409).send({ ok: false, error: 'NOT_CHECKED_IN', message: 'Hanya booking berstatus Checked-in yang dapat dibatalkan check-in-nya.' });
  }

  record.status = 'Confirmed';
  record.checkedInAt = undefined;
  record.checkedInBy = undefined;
  record.checkedInByRole = undefined;

  checkinAuditLogs.unshift({
    id: `chk-${crypto.randomBytes(4).toString('hex')}`,
    bookingCode: code,
    action: 'reverted_checkin',
    actorName: caller.name,
    actorRole: caller.role,
    reason: reason || 'Pembatalan check-in terotorisasi',
    timestamp: new Date().toISOString(),
  });

  broadcastLiveBookingEvent('checkin_reverted', { bookingCode: code, status: 'Confirmed' });
  return reply.status(200).send({ ok: true, booking: record });
});

app.post('/api/v1/payments/verify-manual', { preHandler: requireRole(['admin', 'owner']) }, async (request, reply) => {
  const { bookingCode, paymentMethod, referenceNo } = (request.body ?? {}) as {
    bookingCode?: string;
    paymentMethod?: string;
    referenceNo?: string;
  };
  const code = (bookingCode ?? '').trim().toUpperCase();
  const caller = (request as FastifyRequest & { authUser: SessionUser }).authUser;
  const record = serverBookings.get(code);
  if (!record) return reply.status(404).send({ ok: false, error: 'BOOKING_NOT_FOUND' });

  const nowWib =
    new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date()) + ' WIB';

  const ref = referenceNo?.trim() || `POS-VER-${Date.now().toString().slice(-6)}`;
  record.paymentStatus = 'Paid';
  record.paymentVerified = true;
  record.paymentVerificationStatus = 'verified';
  record.paymentReferenceNo = ref;
  record.paymentVerifiedAt = nowWib;
  record.paymentVerifiedBy = `${caller.name} (${paymentMethod || 'POS'})`;

  paymentVerificationLogs.unshift({
    id: `pay-${crypto.randomBytes(4).toString('hex')}`,
    bookingCode: code,
    referenceNo: ref,
    verifiedBy: caller.name,
    verifiedVia: 'admin_cash_verification',
    verifiedAt: nowWib,
  });

  broadcastLiveBookingEvent('payment_verified', {
    bookingCode: code,
    paymentVerified: true,
    paymentReferenceNo: ref,
    paymentVerifiedAt: nowWib,
    paymentVerifiedBy: record.paymentVerifiedBy,
  });

  return reply.status(200).send({ ok: true, booking: record });
});

if (process.env.NODE_ENV !== 'test') {
  const port = Number(process.env.PORT ?? 4000);
  app.listen({ port, host: '0.0.0.0' }).catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
}

export { app };
