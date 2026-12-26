import crypto from 'node:crypto';
import {
  GOOGLE_DRIVE_PRIVATE_FOLDERS,
  GOOGLE_ROLE_SCOPES,
  getMissingGoogleEnvVars,
  isGoogleOAuthConfigured,
  loadGoogleConfig,
} from '../config/google.config';

export interface EncryptedTokenBlob {
  ciphertext: string;
  iv: string;
  authTag: string;
}

export interface StoredGoogleConnection {
  scopeOwner: string;
  connectedEmail?: string;
  scopes: string[];
  accessTokenEnc: EncryptedTokenBlob;
  refreshTokenEnc?: EncryptedTokenBlob;
  expiresAt: number;
  status: 'connected' | 'expired' | 'disconnected' | 'error';
  lastSyncAt?: string;
  lastError?: string;
  driveFolders: Record<string, string>;
}

export interface SyncedCalendarEventRecord {
  bookingCode: string;
  googleEventId: string;
  calendarId: string;
  summary: string;
  startIso: string;
  endIso: string;
  status: 'confirmed' | 'updated' | 'cancelled';
  updatedAt: string;
}

// Runtime encrypted store (production persists to google_integrations & google_calendar_events tables)
const connections = new Map<string, StoredGoogleConnection>();
const syncedCalendarEvents = new Map<string, SyncedCalendarEventRecord>();
const oauthStates = new Map<string, { userId: string; role: 'owner' | 'admin' | 'staff' | 'customer'; expiresAt: number }>();

function deriveAesKey(rawHex: string): Buffer {
  return crypto.createHash('sha256').update(rawHex || 'ephemeral-key').digest();
}

export function encryptToken(plaintext: string, keyMaterial: string): EncryptedTokenBlob {
  const key = deriveAesKey(keyMaterial);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return {
    ciphertext: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    authTag: cipher.getAuthTag().toString('base64'),
  };
}

export function decryptToken(blob: EncryptedTokenBlob, keyMaterial: string): string {
  const key = deriveAesKey(keyMaterial);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(blob.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(blob.authTag, 'base64'));
  const plain = Buffer.concat([
    decipher.update(Buffer.from(blob.ciphertext, 'base64')),
    decipher.final(),
  ]);
  return plain.toString('utf8');
}

export function getGoogleIntegrationStatus(scopeOwner = 'salon_workspace') {
  const cfg = loadGoogleConfig();
  const missingEnv = getMissingGoogleEnvVars(cfg);
  const configured = missingEnv.length === 0;
  const conn = connections.get(scopeOwner);

  return {
    configured,
    missingEnv,
    connected: Boolean(configured && conn && conn.status === 'connected'),
    status: !configured ? 'not_configured' : conn?.status ?? 'disconnected',
    connectedEmail: conn?.connectedEmail ?? null,
    scopes: conn?.scopes ?? [],
    lastSyncAt: conn?.lastSyncAt ?? null,
    lastError: conn?.lastError ?? null,
    driveFolders: GOOGLE_DRIVE_PRIVATE_FOLDERS.map((f) => ({
      ...f,
      remoteFolderId: conn?.driveFolders[f.key] ?? null,
    })),
    syncedEventCount: syncedCalendarEvents.size,
  };
}

export function buildGoogleOAuthUrl(
  userId: string,
  role: 'owner' | 'admin' | 'staff' | 'customer'
): { ok: boolean; authUrl?: string; error?: string; missingEnv?: string[] } {
  const cfg = loadGoogleConfig();
  const missingEnv = getMissingGoogleEnvVars(cfg);
  if (missingEnv.length > 0) {
    return {
      ok: false,
      error: 'Integrasi Google OAuth 2.0 belum dikonfigurasi pada server. Lengkapi variabel environment terlebih dahulu.',
      missingEnv,
    };
  }

  const state = crypto.randomBytes(20).toString('hex');
  oauthStates.set(state, { userId, role, expiresAt: Date.now() + 10 * 60 * 1000 });

  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: cfg.redirectUri,
    response_type: 'code',
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    scope: GOOGLE_ROLE_SCOPES[role].join(' '),
    state,
  });

  return {
    ok: true,
    authUrl: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
  };
}

export async function handleGoogleOAuthCallback(code: string, state: string) {
  const cfg = loadGoogleConfig();
  if (!isGoogleOAuthConfigured(cfg)) {
    return { ok: false, error: 'GOOGLE_NOT_CONFIGURED' };
  }
  const st = oauthStates.get(state);
  if (!st || Date.now() > st.expiresAt) {
    oauthStates.delete(state);
    return { ok: false, error: 'INVALID_OR_EXPIRED_OAUTH_STATE' };
  }
  oauthStates.delete(state);

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      redirect_uri: cfg.redirectUri,
      grant_type: 'authorization_code',
    }),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text();
    return { ok: false, error: `GOOGLE_TOKEN_EXCHANGE_FAILED: ${errText.slice(0, 180)}` };
  }

  const tokens = (await tokenRes.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
    scope?: string;
  };

  let email: string | undefined;
  try {
    const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (userInfoRes.ok) {
      const ui = (await userInfoRes.json()) as { email?: string };
      email = ui.email;
    }
  } catch {
    // optional profile lookup
  }

  const scopeOwner = st.role === 'owner' || st.role === 'admin' ? 'salon_workspace' : st.userId;
  connections.set(scopeOwner, {
    scopeOwner,
    connectedEmail: email,
    scopes: (tokens.scope ?? '').split(' ').filter(Boolean),
    accessTokenEnc: encryptToken(tokens.access_token, cfg.encryptionKeyHex),
    refreshTokenEnc: tokens.refresh_token
      ? encryptToken(tokens.refresh_token, cfg.encryptionKeyHex)
      : undefined,
    expiresAt: Date.now() + tokens.expires_in * 1000,
    status: 'connected',
    lastSyncAt: new Date().toISOString(),
    driveFolders: {},
  });

  return { ok: true, connectedEmail: email, scopeOwner };
}

async function getValidAccessToken(scopeOwner = 'salon_workspace'): Promise<{ ok: boolean; accessToken?: string; error?: string }> {
  const cfg = loadGoogleConfig();
  if (!isGoogleOAuthConfigured(cfg)) {
    return { ok: false, error: 'GOOGLE_NOT_CONFIGURED' };
  }
  const conn = connections.get(scopeOwner);
  if (!conn || conn.status === 'disconnected') {
    return { ok: false, error: 'GOOGLE_NOT_CONNECTED' };
  }

  // Refresh proactively if within 5 minutes of expiry
  if (Date.now() > conn.expiresAt - 5 * 60 * 1000) {
    if (!conn.refreshTokenEnc) {
      conn.status = 'expired';
      return { ok: false, error: 'GOOGLE_TOKEN_EXPIRED_RECONNECT_REQUIRED' };
    }
    const refreshToken = decryptToken(conn.refreshTokenEnc, cfg.encryptionKeyHex);
    const refreshRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    });
    if (!refreshRes.ok) {
      conn.status = 'error';
      conn.lastError = 'Refresh token gagal diperbarui; hubungkan ulang akun Google.';
      return { ok: false, error: 'GOOGLE_REFRESH_FAILED' };
    }
    const refreshed = (await refreshRes.json()) as { access_token: string; expires_in: number };
    conn.accessTokenEnc = encryptToken(refreshed.access_token, cfg.encryptionKeyHex);
    conn.expiresAt = Date.now() + refreshed.expires_in * 1000;
    conn.status = 'connected';
    conn.lastError = undefined;
  }

  return { ok: true, accessToken: decryptToken(conn.accessTokenEnc, cfg.encryptionKeyHex) };
}

export async function disconnectGoogleIntegration(scopeOwner = 'salon_workspace') {
  const cfg = loadGoogleConfig();
  const conn = connections.get(scopeOwner);
  if (conn && isGoogleOAuthConfigured(cfg)) {
    try {
      const token = decryptToken(conn.accessTokenEnc, cfg.encryptionKeyHex);
      await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, {
        method: 'POST',
      });
    } catch {
      // ignore network errors on revoke
    }
  }
  connections.delete(scopeOwner);
  return { ok: true };
}

/**
 * Idempotent Google Calendar synchronization (upsert / update / cancel by bookingCode).
 * Never duplicates events when triggered repeatedly; never claims success if OAuth is unconfigured.
 */
export async function syncBookingToGoogleCalendar(payload: {
  bookingCode: string;
  serviceSummary: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  durationMinutes: number;
  action: 'upsert' | 'cancel';
  assignedStaffName?: string;
  roomName?: string;
  scopeOwner?: string;
}) {
  const tokenRes = await getValidAccessToken(payload.scopeOwner ?? 'salon_workspace');
  if (!tokenRes.ok || !tokenRes.accessToken) {
    return {
      ok: false,
      error: tokenRes.error ?? 'GOOGLE_NOT_CONNECTED',
      message:
        tokenRes.error === 'GOOGLE_NOT_CONFIGURED'
          ? 'Google Calendar API belum aktif karena kredensial OAuth 2.0 server belum dikonfigurasi. Gunakan tombol "Tambah ke Google Calendar" pribadi atau lengkapi kredensial Google Cloud.'
          : 'Akun Google Workspace salon belum terhubung. Hubungkan terlebih dahulu di menu Integrasi Google.',
    };
  }

  const cfg = loadGoogleConfig();
  const existing = syncedCalendarEvents.get(payload.bookingCode);
  const startIso = `${payload.date}T${payload.startTime}:00+07:00`;
  const endDate = new Date(new Date(startIso).getTime() + payload.durationMinutes * 60_000);
  const endIso = endDate.toISOString();

  if (payload.action === 'cancel') {
    if (!existing) {
      return { ok: true, action: 'noop_not_synced' };
    }
    const delRes = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(cfg.defaultCalendarId)}/events/${encodeURIComponent(existing.googleEventId)}`,
      { method: 'DELETE', headers: { Authorization: `Bearer ${tokenRes.accessToken}` } }
    );
    if (!delRes.ok && delRes.status !== 410) {
      return { ok: false, error: 'GOOGLE_CALENDAR_DELETE_FAILED' };
    }
    syncedCalendarEvents.set(payload.bookingCode, {
      ...existing,
      status: 'cancelled',
      updatedAt: new Date().toISOString(),
    });
    return { ok: true, action: 'deleted', googleEventId: existing.googleEventId };
  }

  const eventBody = {
    summary: `Aurelia Treatment: ${payload.serviceSummary} (${payload.bookingCode})`,
    location: 'Aurelia House of Beauty — Bukit Cimanggu City, Kota Bogor',
    description: `Kode Booking: ${payload.bookingCode}\nLayanan: ${payload.serviceSummary}\nDurasi: ${payload.durationMinutes} menit${
      payload.roomName ? `\nRuangan: ${payload.roomName}` : ''
    }${payload.assignedStaffName ? `\nStaf Bertugas: ${payload.assignedStaffName}` : ''}`,
    start: { dateTime: startIso, timeZone: 'Asia/Jakarta' },
    end: { dateTime: endIso, timeZone: 'Asia/Jakarta' },
    extendedProperties: { private: { bookingCode: payload.bookingCode } },
  };

  const url = existing
    ? `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(cfg.defaultCalendarId)}/events/${encodeURIComponent(existing.googleEventId)}`
    : `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(cfg.defaultCalendarId)}/events`;

  const res = await fetch(url, {
    method: existing ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${tokenRes.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(eventBody),
  });

  if (!res.ok) {
    return { ok: false, error: 'GOOGLE_CALENDAR_SYNC_FAILED' };
  }
  const data = (await res.json()) as { id: string };
  const record: SyncedCalendarEventRecord = {
    bookingCode: payload.bookingCode,
    googleEventId: data.id,
    calendarId: cfg.defaultCalendarId,
    summary: eventBody.summary,
    startIso,
    endIso,
    status: existing ? 'updated' : 'confirmed',
    updatedAt: new Date().toISOString(),
  };
  syncedCalendarEvents.set(payload.bookingCode, record);
  return { ok: true, action: existing ? 'updated' : 'created', event: record };
}

/**
 * Archives private operational documents (PDF invoice, Excel report, training docs) to Google Drive.
 * Strictly private (never creates public 'anyone' permission for customer PII or sensitive files).
 */
export async function archiveFileToGoogleDrive(payload: {
  folderCategory: 'invoices' | 'pdf_reports' | 'excel_reports' | 'administration' | 'staff_training' | 'operations';
  fileName: string;
  mimeType: string;
  base64Content: string;
}) {
  const tokenRes = await getValidAccessToken('salon_workspace');
  if (!tokenRes.ok || !tokenRes.accessToken) {
    return {
      ok: false,
      error: tokenRes.error ?? 'GOOGLE_NOT_CONNECTED',
      message:
        tokenRes.error === 'GOOGLE_NOT_CONFIGURED'
          ? 'Arsip Google Drive memerlukan konfigurasi OAuth 2.0 (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_TOKEN_ENCRYPTION_KEY).'
          : 'Hubungkan akun Google Workspace salon terlebih dahulu untuk mengarsipkan dokumen ke Drive.',
    };
  }

  const boundary = `aurelia-${crypto.randomBytes(8).toString('hex')}`;
  const metadata = JSON.stringify({
    name: payload.fileName,
    mimeType: payload.mimeType,
    description: `Arsip privat Aurelia House of Beauty — Kategori: ${payload.folderCategory}`,
  });

  const fileBytes = Buffer.from(payload.base64Content, 'base64');
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n`),
    Buffer.from(`--${boundary}\r\nContent-Type: ${payload.mimeType}\r\nContent-Transfer-Encoding: base64\r\n\r\n`),
    Buffer.from(fileBytes.toString('base64')),
    Buffer.from(`\r\n--${boundary}--`),
  ]);

  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokenRes.accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );

  if (!uploadRes.ok) {
    return { ok: false, error: 'GOOGLE_DRIVE_UPLOAD_FAILED' };
  }
  const uploaded = (await uploadRes.json()) as { id: string; name: string; webViewLink?: string };
  return { ok: true, file: uploaded, visibility: 'private' };
}

/**
 * Sends an official invoice via Gmail API when Google OAuth with gmail.send scope is active.
 */
export async function sendInvoiceViaGmail(payload: {
  toEmail: string;
  subject: string;
  plainTextBody: string;
}) {
  const tokenRes = await getValidAccessToken('salon_workspace');
  if (!tokenRes.ok || !tokenRes.accessToken) {
    return {
      ok: false,
      error: tokenRes.error ?? 'GOOGLE_NOT_CONNECTED',
      message:
        'Pengiriman email invoice otomatis memerlukan koneksi Gmail OAuth 2.0 aktif pada pengaturan Integrasi Google Owner.',
    };
  }

  const rfc2822 = [
    `To: ${payload.toEmail}`,
    `Subject: ${payload.subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    payload.plainTextBody,
  ].join('\r\n');

  const raw = Buffer.from(rfc2822)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const sendRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${tokenRes.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  if (!sendRes.ok) {
    return { ok: false, error: 'GMAIL_SEND_FAILED' };
  }
  const data = (await sendRes.json()) as { id: string };
  return { ok: true, messageId: data.id };
}
