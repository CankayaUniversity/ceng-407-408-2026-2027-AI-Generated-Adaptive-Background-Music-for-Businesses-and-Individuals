import {
  BanknotesIcon,
  ChartBarIcon,
  ClipboardDocumentListIcon,
  FlagIcon,
  GlobeAltIcon,
  QueueListIcon,
  ServerStackIcon,
  UsersIcon,
} from '@heroicons/react/24/outline'

import type { MenuPage } from '@/components/page-link'
import type { AdminPlace } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'
import type { AdminPageName } from '@/locales/admin-texts'

type AdminPage = { place: AdminPlace; Icon: MenuPage['Icon'] }

export const adminPages: Record<AdminPageName, AdminPage> = {
  overview: { place: '', Icon: ChartBarIcon },
  services: { place: '/services', Icon: ServerStackIcon },
  budget: { place: '/budget', Icon: BanknotesIcon },
  site: { place: '/site', Icon: GlobeAltIcon },
  people: { place: '/people', Icon: UsersIcon },
  reports: { place: '/reports', Icon: FlagIcon },
  work: { place: '/work', Icon: QueueListIcon },
  log: { place: '/log', Icon: ClipboardDocumentListIcon },
}

const allPages: AdminPageName[] = [
  'overview',
  'services',
  'budget',
  'site',
  'people',
  'reports',
  'work',
  'log',
]

export function findPagesOf(role: Schema<'Role'> | undefined): AdminPageName[] {
  return role === 'admin' ? allPages : ['reports']
}
