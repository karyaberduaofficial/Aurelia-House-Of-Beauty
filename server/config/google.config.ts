export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  encryptionKeyHex: string;
  defaultCalendarId: string;
  driveRootFolderName: string;
}

export const GOOGLE_REQUIRED_ENV_VARS = [
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'GOOGLE_REDIRECT_URI',
  'GOOGLE_TOKEN_ENCRYPTION_KEY',
] as const;

export const GOOGLE_ROLE_SCOPES: Record<'owner' | 'admin' | 'staff' | 'customer', string[]> = {
  owner: [
    'openid',
    'email',
    'https://www.googleapis.com/auth/calendar.events',
    'https://www.googleapis.com/auth/drive.file',
    'https://www.googleapis.com/auth/gmail.send',
    'https://www.googleapis.com/auth/spreadsheets',
  ],
  admin: [
    'openid',
    'email',
    'https://www.googleapis.com/auth/calendar.events',
    'https://www.googleapis.com/auth/drive.file',
    'https://www.googleapis.com/auth/gmail.send',
  ],
  staff: [
    'openid',
    'email',
    'https://www.googleapis.com/auth/calendar.events.readonly',
  ],
  customer: [
    'openid',
    'email',
    'https://www.googleapis.com/auth/calendar.events',
  ],
};

export const GOOGLE_DRIVE_PRIVATE_FOLDERS = [
  { key: 'invoices', name: '01_Invoices_Pelanggan', visibility: 'private_owner_admin' },
  { key: 'pdf_reports', name: '02_Arsip_Laporan_PDF', visibility: 'private_owner_admin' },
  { key: 'excel_reports', name: '03_Arsip_Laporan_Excel', visibility: 'private_owner_admin' },
  { key: 'administration', name: '04_Dokumen_Administrasi', visibility: 'private_owner_admin' },
  { key: 'staff_training', name: '05_Dokumen_Pelatihan_Staf', visibility: 'private_owner_admin_staff' },
  { key: 'operations', name: '06_Pendukung_Operasional', visibility: 'private_owner_admin' },
] as const;

export function loadGoogleConfig(): GoogleOAuthConfig {
  return {
    clientId: (process.env.GOOGLE_CLIENT_ID ?? '').trim(),
    clientSecret: (process.env.GOOGLE_CLIENT_SECRET ?? '').trim(),
    redirectUri: (
      process.env.GOOGLE_REDIRECT_URI ?? 'http://localhost:4000/api/v1/integrations/google/callback'
    ).trim(),
    encryptionKeyHex: (process.env.GOOGLE_TOKEN_ENCRYPTION_KEY ?? '').trim(),
    defaultCalendarId: (process.env.GOOGLE_CALENDAR_ID ?? 'primary').trim(),
    driveRootFolderName: (process.env.GOOGLE_DRIVE_ROOT_FOLDER ?? 'Aurelia House of Beauty (Private)').trim(),
  };
}

export function getMissingGoogleEnvVars(cfg: GoogleOAuthConfig = loadGoogleConfig()): string[] {
  const missing: string[] = [];
  if (!cfg.clientId) missing.push('GOOGLE_CLIENT_ID');
  if (!cfg.clientSecret) missing.push('GOOGLE_CLIENT_SECRET');
  if (!cfg.redirectUri) missing.push('GOOGLE_REDIRECT_URI');
  if (!cfg.encryptionKeyHex || cfg.encryptionKeyHex.length < 32) {
    missing.push('GOOGLE_TOKEN_ENCRYPTION_KEY');
  }
  return missing;
}

export function isGoogleOAuthConfigured(cfg: GoogleOAuthConfig = loadGoogleConfig()): boolean {
  return getMissingGoogleEnvVars(cfg).length === 0;
}
