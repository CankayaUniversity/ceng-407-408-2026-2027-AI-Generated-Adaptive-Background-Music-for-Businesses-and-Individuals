import {
  BellIcon,
  BookOpenIcon,
  ClockIcon,
  GlobeAltIcon,
  HomeIcon,
  MagnifyingGlassIcon,
  MusicalNoteIcon,
  QuestionMarkCircleIcon,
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
  QuestionMarkCircleIcon as QuestionMarkCircleSolidIcon,
  SparklesIcon as SparklesSolidIcon,
} from '@heroicons/react/24/solid'
import type { MenuPage } from '@/components/page-link'
import type { PageName } from '@/lib/page-title'

export const menuPages = {
  home: { href: '/home', Icon: HomeIcon, OpenIcon: HomeSolidIcon },
  search: { href: '/search', Icon: MagnifyingGlassIcon, OpenIcon: MagnifyingGlassSolidIcon },
  explore: { href: '/explore', Icon: GlobeAltIcon, OpenIcon: GlobeAltSolidIcon },
  library: { href: '/library', Icon: BookOpenIcon, OpenIcon: BookOpenSolidIcon },
  history: { href: '/history', Icon: ClockIcon, OpenIcon: ClockSolidIcon },
  notifications: { href: '/notifications', Icon: BellIcon, OpenIcon: BellSolidIcon },
  create: { href: '/create', Icon: MusicalNoteIcon, OpenIcon: MusicalNoteSolidIcon },
  mood: { href: '/mood', Icon: SparklesIcon, OpenIcon: SparklesSolidIcon },
  help: { href: '/help', Icon: QuestionMarkCircleIcon, OpenIcon: QuestionMarkCircleSolidIcon },
} satisfies Partial<Record<PageName, MenuPage>>

export type MenuPageName = keyof typeof menuPages
