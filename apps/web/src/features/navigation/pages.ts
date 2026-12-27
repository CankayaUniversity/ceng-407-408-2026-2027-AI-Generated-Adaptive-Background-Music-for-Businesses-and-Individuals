import {
  MovingClock,
  MovingCompass,
  MovingHelp,
  MovingHome,
  MovingLibrary,
  MovingMood,
  MovingNote,
} from '@/components/moving-icon/page-icons'
import { MovingSettings } from '@/components/moving-icon/action-icons'
import type { MenuPage } from '@/components/page-link'
import type { PageName } from '@/lib/page-title'

export const menuPages = {
  home: { href: '/home', Icon: MovingHome },
  explore: { href: '/explore', Icon: MovingCompass },
  create: { href: '/create', Icon: MovingNote },
  mood: { href: '/mood', Icon: MovingMood },
  library: { href: '/library', Icon: MovingLibrary },
  history: { href: '/history', Icon: MovingClock },
  settings: { href: '/settings', Icon: MovingSettings },
  help: { href: '/help', Icon: MovingHelp },
} satisfies Partial<Record<PageName, MenuPage>>
