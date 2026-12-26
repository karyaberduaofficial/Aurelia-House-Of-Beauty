import type { UserRole } from '../types/domain';

export function sanitizePlainText(input: string, maxLen = 500): string {
  return input
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function createIdempotencyKey(prefix: string): string {
  const rand = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`;
}

export type PermissionAction =
  | 'view_public'
  | 'manage_bookings'
  | 'assign_staff'
  | 'manage_pos'
  | 'manage_inventory'
  | 'manage_cms'
  | 'view_owner_bi'
  | 'approve_refund_or_expense'
  | 'manage_rbac_and_settings'
  | 'view_full_audit_log';

const ROLE_PERMISSIONS: Record<UserRole, PermissionAction[]> = {
  customer: ['view_public'],
  admin: [
    'view_public',
    'manage_bookings',
    'assign_staff',
    'manage_pos',
    'manage_inventory',
    'manage_cms',
  ],
  owner: [
    'view_public',
    'manage_bookings',
    'assign_staff',
    'manage_pos',
    'manage_inventory',
    'manage_cms',
    'view_owner_bi',
    'approve_refund_or_expense',
    'manage_rbac_and_settings',
    'view_full_audit_log',
  ],
};

export function hasPermission(role: UserRole, action: PermissionAction): boolean {
  return ROLE_PERMISSIONS[role].includes(action);
}
