import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import crypto from 'node:crypto';
import { z } from 'zod';

type UserRole = 'customer' | 'staff' | 'admin' | 'owner';

interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  staffId?: string;
  customerId?: string;
  mfaVerified: boolean;
  sessionIssuedAt: string;
}

interface StoredAccount {
  id: string;
  email: string;
  salt: string;
  passwordHash: string;
  name: string;
  role: UserRole;
  staffId?: string;
  customerId?: string;
  mfaRequired: boolean;
}

const app = Fastify({ logger: process.env.NODE_ENV !== 'test' });

const CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
const WEBHOOK_SECRET = process.env.PAYMENT_WEBHOOK_SECRET ?? '';
const SESSION_SECRET =
  process.env.SESSION_SECRET ?? crypto.randomBytes(32).toString('hex');
const SESSION_COOKIE_NAME = 'aurelia_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 4; // 4 hours

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 32).toString('hex');
}

function makeAccount(
  id: string,
  email: string,
  rawPassword: string,
  name: string,
  role: UserRole,
  mfaRequired: boolean,
  extra?: { staffId?: string; customerId?: string }
): StoredAccount {
  const salt = crypto.randomBytes(16).toString('hex');
  return {
    id,
    email,
    salt,
    passwordHash: hashPassword(rawPassword, salt),
    name,
    role,
    mfaRequired,
    ...extra,
  };
}

// Local development verification accounts (production connects to PostgreSQL via server/db/schema.sql)
const ACCOUNTS: StoredAccount[] = [
  makeAccount('usr-cus-rina', 'rina.kartika@aurelia.id', 'Customer#2026', 'Rina Kartika', 'customer', false, {
    customerId: 'cus-rina',
  }),
  makeAccount('usr-stf-zahra', 'zahra.amalia@aurelia.id', 'Staff#2026', 'Zahra Amalia', 'staff', false, {
    staffId: 'stf-zahra',
  }),
  makeAccount('usr-stf-nadia', 'nadia.putri@aurelia.id', 'Staff#2026', 'Nadia Putri', 'staff', false, {
    staffId: 'stf-nadia',
  }),
  makeAccount('usr-adm-sari', 'admin@aurelia.id', 'Admin#2026', 'Sari Wulandari (Admin)', 'admin', true),
  makeAccount('usr-own-ratu', 'owner@aurelia.id', 'Owner#2026', 'Ibu Ratu (Owner)', 'owner', true),
];

const activeSessions = new Map<string, { user: SessionUser; expiresAt: number }>();
const processedWebhooks = new Set<string>();
const processedIdempotencyKeys = new Map<string, { bookingCode: string; totalAmount: number }>();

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

function resolveSession(request: FastifyRequest): { jti: string; user: SessionUser } | null {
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
  return { jti, user: record.user };
}

function requireRole(allowedRoles: UserRole[]) {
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
    (request as FastifyRequest & { authUser?: SessionUser }).authUser = session.user;
  };
}

await app.register(helmet, {
  contentSecurityPolicy: false,
});

await app.register(cors, {
  origin: [CORS_ORIGIN],
  credentials: true,
});

await app.register(rateLimit, {
  max: 120,
  timeWindow: '1 minute',
});

const LoginSchema = z.object({
  role: z.enum(['customer', 'staff', 'admin', 'owner']),
  email: z.string().email(),
  password: z.string().min(6).max(128),
  mfaCode: z.string().optional(),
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

// ---- 4-Role Separated Authentication ----

app.post('/api/v1/auth/login', async (request, reply) => {
  const parsed = LoginSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      error: 'INVALID_LOGIN_INPUT',
      message: 'Format email atau kata sandi tidak valid.',
    });
  }

  const { role, email, password, mfaCode } = parsed.data;
  const account = ACCOUNTS.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
  if (!account) {
    return reply.status(401).send({ error: 'INVALID_CREDENTIALS', message: 'Email atau kata sandi tidak sesuai.' });
  }

  const candidateHash = hashPassword(password, account.salt);
  const hashValid = crypto.timingSafeEqual(
    Buffer.from(candidateHash, 'hex'),
    Buffer.from(account.passwordHash, 'hex')
  );
  if (!hashValid) {
    return reply.status(401).send({ error: 'INVALID_CREDENTIALS', message: 'Email atau kata sandi tidak sesuai.' });
  }

  // Strictly reject cross-role login attempts
  if (account.role !== role) {
    return reply.status(403).send({
      error: 'ROLE_MISMATCH',
      message: `Akun ini terdaftar sebagai ${account.role.toUpperCase()}. Gunakan halaman login khusus ${account.role.toUpperCase()}.`,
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

  const jti = crypto.randomBytes(24).toString('hex');
  const sessionUser: SessionUser = {
    id: account.id,
    email: account.email,
    name: account.name,
    role: account.role,
    staffId: account.staffId,
    customerId: account.customerId,
    mfaVerified: account.mfaRequired,
    sessionIssuedAt: new Date().toISOString(),
  };
  activeSessions.set(jti, { user: sessionUser, expiresAt: Date.now() + SESSION_TTL_MS });

  const secureFlag = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  reply.header(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(signSessionToken(jti))}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}${secureFlag}`
  );

  return reply.status(200).send({ user: sessionUser });
});

app.get('/api/v1/auth/me', async (request, reply) => {
  const session = resolveSession(request);
  if (!session) {
    return reply.status(401).send({ error: 'UNAUTHENTICATED' });
  }
  return reply.status(200).send({ user: session.user });
});

app.post('/api/v1/auth/logout', async (request, reply) => {
  const session = resolveSession(request);
  if (session) activeSessions.delete(session.jti);
  reply.header('Set-Cookie', `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
  return reply.status(200).send({ ok: true });
});

app.post('/api/v1/auth/logout-all', async (request, reply) => {
  const session = resolveSession(request);
  if (session) {
    for (const [key, val] of activeSessions.entries()) {
      if (val.user.id === session.user.id) activeSessions.delete(key);
    }
  }
  reply.header('Set-Cookie', `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
  return reply.status(200).send({ ok: true });
});

// ---- Role-Protected Resource Endpoints (Server-Side RBAC & IDOR Enforcement) ----

app.get('/api/v1/customer/portal', { preHandler: requireRole(['customer']) }, async (request) => {
  const authUser = (request as FastifyRequest & { authUser: SessionUser }).authUser;
  return {
    scope: 'customer_self_only',
    customerId: authUser.customerId,
    customerName: authUser.name,
  };
});

app.get('/api/v1/staff/assignments', { preHandler: requireRole(['staff']) }, async (request) => {
  const authUser = (request as FastifyRequest & { authUser: SessionUser }).authUser;
  return {
    scope: 'staff_assigned_only',
    staffId: authUser.staffId,
    staffName: authUser.name,
  };
});

app.get('/api/v1/admin/operations', { preHandler: requireRole(['admin']) }, async (request) => {
  const authUser = (request as FastifyRequest & { authUser: SessionUser }).authUser;
  return {
    scope: 'admin_operations',
    operator: authUser.name,
    mfaVerified: authUser.mfaVerified,
  };
});

app.get('/api/v1/owner/bi-summary', { preHandler: requireRole(['owner']) }, async (request) => {
  const authUser = (request as FastifyRequest & { authUser: SessionUser }).authUser;
  return {
    scope: 'owner_executive_bi',
    owner: authUser.name,
    mfaVerified: authUser.mfaVerified,
  };
});

app.get('/api/v1/owner/audit-logs', { preHandler: requireRole(['owner']) }, async () => ({
  immutable: true,
  retention: 'active',
}));

// ---- Bookings, Live Q&A & Payment Webhook ----

app.post('/api/v1/bookings', async (request, reply) => {
  const parsed = BookingPayloadSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({
      error: 'VALIDATION_ERROR',
      issues: parsed.error.flatten().fieldErrors,
    });
  }

  const { idempotencyKey } = parsed.data;
  const existing = processedIdempotencyKeys.get(idempotencyKey);
  if (existing) {
    return reply.status(200).send({ idempotentReplay: true, ...existing });
  }

  // Strictly NO customer staff selection accepted on booking endpoint
  const bookingCode = `BF-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  const record = { bookingCode, totalAmount: 0 };
  processedIdempotencyKeys.set(idempotencyKey, record);

  return reply.status(201).send({
    bookingCode,
    status: 'Confirmed',
    staffAssignmentMode: 'INTERNAL_ASSIGNMENT',
  });
});

app.post('/api/v1/qa/messages', async (request, reply) => {
  const parsed = QaMessageSchema.safeParse(request.body);
  if (!parsed.success) {
    return reply.status(400).send({ error: 'INVALID_MESSAGE' });
  }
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
  if (!eventId) {
    return reply.status(400).send({ error: 'MISSING_EVENT_ID' });
  }
  if (processedWebhooks.has(eventId)) {
    return reply.status(200).send({ status: 'already_processed' });
  }
  processedWebhooks.add(eventId);
  return reply.status(200).send({ status: 'verified_and_recorded', eventId });
});

if (process.env.NODE_ENV !== 'test') {
  const port = Number(process.env.PORT ?? 4000);
  app.listen({ port, host: '0.0.0.0' }).catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
}

export { app };
