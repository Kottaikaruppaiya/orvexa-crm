import { ModuleKey, UserRole } from '../types/crm';

export const INTERNAL_ROLES: UserRole[] = [
  'Company Owner',
  'Administrator',
  'Sales Manager',
  'Sales Executive',
  'Marketing Manager',
  'Support Agent',
  'Accountant',
  'Viewer',
];

const ALL_MODULES: ModuleKey[] = [
  'dashboard',
  'leads',
  'contacts',
  'companies',
  'deals',
  'products',
  'quotations',
  'invoices',
  'tasks',
  'calendar',
  'documents',
  'marketing',
  'communication',
  'support',
  'automation',
  'reports',
  'employees',
  'integrations',
  'notifications',
  'settings',
  'profile',
];

export const ROLE_ALLOWED_MODULES: Record<UserRole, ModuleKey[]> = {
  'Company Owner': ALL_MODULES,
  Administrator: ALL_MODULES,
  'Sales Manager': [
    'dashboard',
    'leads',
    'contacts',
    'companies',
    'deals',
    'products',
    'quotations',
    'invoices',
    'tasks',
    'calendar',
    'documents',
    'marketing',
    'communication',
    'reports',
    'notifications',
    'profile',
  ],
  'Sales Executive': [
    'dashboard',
    'leads',
    'contacts',
    'companies',
    'deals',
    'products',
    'quotations',
    'tasks',
    'calendar',
    'documents',
    'communication',
    'notifications',
    'profile',
  ],
  'Marketing Manager': [
    'dashboard',
    'leads',
    'contacts',
    'companies',
    'tasks',
    'calendar',
    'documents',
    'marketing',
    'communication',
    'reports',
    'notifications',
    'profile',
  ],
  'Support Agent': [
    'dashboard',
    'contacts',
    'companies',
    'tasks',
    'calendar',
    'documents',
    'communication',
    'support',
    'notifications',
    'profile',
  ],
  Accountant: [
    'dashboard',
    'contacts',
    'companies',
    'products',
    'quotations',
    'invoices',
    'tasks',
    'documents',
    'reports',
    'notifications',
    'profile',
  ],
  Viewer: [
    'dashboard',
    'leads',
    'contacts',
    'companies',
    'deals',
    'products',
    'quotations',
    'invoices',
    'reports',
    'notifications',
    'profile',
  ],
};

export type PermissionAction =
  | 'create'
  | 'edit'
  | 'delete'
  | 'billing'
  | 'settings'
  | 'employees'
  | 'automation'
  | 'integrations'
  | 'export';

export function canAccessModule(role: UserRole, module: ModuleKey): boolean {
  return ROLE_ALLOWED_MODULES[role]?.includes(module) ?? false;
}

export function canPerformAction(role: UserRole, action: PermissionAction): boolean {
  if (role === 'Viewer') return false;
  if (role === 'Company Owner' || role === 'Administrator') return true;

  switch (action) {
    case 'create':
    case 'edit':
      return true;
    case 'delete':
      return role === 'Sales Manager';
    case 'billing':
      return role === 'Accountant' || role === 'Sales Manager';
    case 'export':
      return role === 'Sales Manager' || role === 'Marketing Manager' || role === 'Accountant';
    case 'settings':
    case 'employees':
    case 'automation':
    case 'integrations':
      return false;
    default:
      return false;
  }
}

export const ROUTE_TO_MODULE: Record<string, ModuleKey> = {
  '/': 'dashboard',
  '/leads': 'leads',
  '/contacts': 'contacts',
  '/companies': 'companies',
  '/deals': 'deals',
  '/products': 'products',
  '/quotations': 'quotations',
  '/invoices': 'invoices',
  '/tasks': 'tasks',
  '/calendar': 'calendar',
  '/documents': 'documents',
  '/marketing': 'marketing',
  '/communication': 'communication',
  '/support': 'support',
  '/automation': 'automation',
  '/reports': 'reports',
  '/employees': 'employees',
  '/team': 'employees',
  '/integrations': 'integrations',
  '/notifications': 'notifications',
  '/settings': 'settings',
  '/profile': 'profile',
};
