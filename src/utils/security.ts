import type { UserRole } from '../types/domain';

export function sanitizePlainText(input: string, maxLen = 500): string {
  return input
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function createIdempotencyKey(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`;
}

export type PermissionAction =
  | 'view_public'
  | 'view_own_portal'
  | 'view_assigned_staff_tasks'
  | 'update_treatment_notes'
  | 'reply_assigned_qa'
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
  customer: ['view_public', 'view_own_portal'],
  staff: [
    'view_public',
    'view_assigned_staff_tasks',
    'update_treatment_notes',
    'reply_assigned_qa',
  ],
  admin: [
    'view_public',
    'manage_bookings',
    'assign_staff',
    'manage_pos',
    'manage_inventory',
    'manage_cms',
    'update_treatment_notes',
    'reply_assigned_qa',
  ],
  owner: [
    'view_public',
    'manage_bookings',
    'assign_staff',
    'manage_pos',
    'manage_inventory',
    'manage_cms',
    'update_treatment_notes',
    'reply_assigned_qa',
    'view_owner_bi',
    'approve_refund_or_expense',
    'manage_rbac_and_settings',
    'view_full_audit_log',
  ],
};

export function hasPermission(role: UserRole | null | undefined, action: PermissionAction): boolean {
  if (!role) return action === 'view_public';
  return ROLE_PERMISSIONS[role].includes(action);
}

export function getHomeRouteForRole(role: UserRole): string {
  switch (role) {
    case 'owner':
      return '/owner';
    case 'admin':
      return '/admin';
    case 'staff':
      return '/staf';
    case 'customer':
    default:
      return '/portal';
  }
}

export function getLoginRouteForRole(role: UserRole): string {
  switch (role) {
    case 'owner':
      return '/login/owner';
    case 'admin':
      return '/login/admin';
    case 'staff':
      return '/login/staf';
    case 'customer':
    default:
      return '/login';
  }
}
