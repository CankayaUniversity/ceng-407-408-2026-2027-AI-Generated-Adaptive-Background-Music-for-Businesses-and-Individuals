'use client'

import { useIsPhone } from '@/lib/use-is-phone'

import type { MenuProps } from './menu-entry'
import { MenuDrawer } from './menu-drawer'
import { MenuPopup } from './menu-popup'

export function Menu(menu: MenuProps) {
  return useIsPhone() ? <MenuDrawer {...menu} /> : <MenuPopup {...menu} />
}
