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
import {
  BanknotesIcon as BanknotesSolidIcon,
  ChartBarIcon as ChartBarSolidIcon,
  ClipboardDocumentListIcon as ClipboardDocumentListSolidIcon,
  FlagIcon as FlagSolidIcon,
  GlobeAltIcon as GlobeAltSolidIcon,
  QueueListIcon as QueueListSolidIcon,
  ServerStackIcon as ServerStackSolidIcon,
  UsersIcon as UsersSolidIcon,
} from '@heroicons/react/24/solid'

import type { MenuPage } from '@/components/page-link'
import { adminAddress, reportsAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'
import type { AdminPageName } from '@/locales/admin-texts'

export const adminPages = {
  overview: { href: adminAddress, Icon: ChartBarIcon, OpenIcon: ChartBarSolidIcon },
  services: { href: '/admin/services', Icon: ServerStackIcon, OpenIcon: ServerStackSolidIcon },
  budget: { href: '/admin/budget', Icon: BanknotesIcon, OpenIcon: BanknotesSolidIcon },
  site: { href: '/admin/site', Icon: GlobeAltIcon, OpenIcon: GlobeAltSolidIcon },
  people: { href: '/admin/people', Icon: UsersIcon, OpenIcon: UsersSolidIcon },
  reports: { href: reportsAddress, Icon: FlagIcon, OpenIcon: FlagSolidIcon },
  work: { href: '/admin/work', Icon: QueueListIcon, OpenIcon: QueueListSolidIcon },
  log: {
    href: '/admin/log',
    Icon: ClipboardDocumentListIcon,
    OpenIcon: ClipboardDocumentListSolidIcon,
  },
} satisfies Record<AdminPageName, MenuPage>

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
