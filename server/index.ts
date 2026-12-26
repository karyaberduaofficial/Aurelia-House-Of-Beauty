import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import crypto from 'node:crypto';
import { z } from 'zod';

const app = Fastify({ logger: true });

const CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
const WEBHOOK_SECRET = process.env.PAYMENT_WEBHOOK_SECRET ?? '';

await app.register(helmet, {
  contentSecurityPolicy: false,
});

await app.register(cors, {
  origin: [CORS_ORIGIN],
  credentials: true,
});

await app.register(rateLimit, {
  max: 100,
  timeWindow: '1 minute',
});

// In-memory store for local dev verification (production connects to PostgreSQL via server/db/schema.sql)
const processedWebhooks = new Set<string>();
const processedIdempotencyKeys = new Map<string, { bookingCode: string; totalAmount: number }>();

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
