import {
  BellIcon,
  BookOpenIcon,
  ClockIcon,
  GlobeAltIcon,
  HomeIcon,
  MagnifyingGlassIcon,
  MusicalNoteIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline'
import {
  BellIcon as BellSolidIcon,
  BookOpenIcon as BookOpenSolidIcon,
  ClockIcon as ClockSolidIcon,
  GlobeAltIcon as GlobeAltSolidIcon,
  HomeIcon as HomeSolidIcon,
  MagnifyingGlassIcon as MagnifyingGlassSolidIcon,
  MusicalNoteIcon as MusicalNoteSolidIcon,
  SparklesIcon as SparklesSolidIcon,
} from '@heroicons/react/24/solid'
import type { Route } from 'next'

import type { PageName } from '@/lib/page-title'

export type NavigationPage = {
  name: PageName
  href: Route
  Icon: typeof HomeIcon
  OpenIcon: typeof HomeIcon
}

export const home: NavigationPage = {
  name: 'home',
  href: '/home',
  Icon: HomeIcon,
  OpenIcon: HomeSolidIcon,
}

export const search: NavigationPage = {
  name: 'search',
  href: '/search',
  Icon: MagnifyingGlassIcon,
  OpenIcon: MagnifyingGlassSolidIcon,
}

export const explore: NavigationPage = {
  name: 'explore',
  href: '/explore',
  Icon: GlobeAltIcon,
  OpenIcon: GlobeAltSolidIcon,
}

export const library: NavigationPage = {
  name: 'library',
  href: '/library',
  Icon: BookOpenIcon,
  OpenIcon: BookOpenSolidIcon,
}

export const history: NavigationPage = {
  name: 'history',
  href: '/history',
  Icon: ClockIcon,
  OpenIcon: ClockSolidIcon,
}

export const notifications: NavigationPage = {
  name: 'notifications',
  href: '/notifications',
  Icon: BellIcon,
  OpenIcon: BellSolidIcon,
}

export const create: NavigationPage = {
  name: 'create',
  href: '/create',
  Icon: MusicalNoteIcon,
  OpenIcon: MusicalNoteSolidIcon,
}

export const mood: NavigationPage = {
  name: 'mood',
  href: '/mood',
  Icon: SparklesIcon,
  OpenIcon: SparklesSolidIcon,
}
