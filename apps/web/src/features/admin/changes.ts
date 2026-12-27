import type { AdminChange, Places } from '@/lib/api/changes'

const accounts = [
  '/api/admin/accounts',
  '/api/admin/audit',
  '/api/admin/dashboard',
  '/api/reports',
] as const

export const adminPlaces: Places<AdminChange> = {
  'post /api/reports/{report_id}/decision': ['/api/reports', '/api/admin/audit'],
  'put /api/admin/providers': ['/api/admin/providers', '/api/admin/audit'],
  'post /api/admin/providers/{kind}/test': ['/api/admin/audit'],
  'put /api/admin/budget': ['/api/admin/budget', '/api/admin/audit'],
  'put /api/admin/site': ['/api/admin/site', '/api/admin/audit'],
  'post /api/admin/door': ['/api/admin/audit'],
  'put /api/admin/mail': ['/api/admin/mail', '/api/admin/audit'],
  'post /api/admin/mail/test': ['/api/admin/audit'],
  'post /api/admin/invitations': ['/api/admin/invitations', '/api/admin/audit'],
  'delete /api/admin/invitations/{invitation_id}': ['/api/admin/invitations', '/api/admin/audit'],
  'put /api/admin/accounts/{account_id}/role': accounts,
  'put /api/admin/accounts/{account_id}/block': accounts,
  'delete /api/admin/accounts/{account_id}/block': accounts,
  'delete /api/admin/accounts/{account_id}': accounts,
}
