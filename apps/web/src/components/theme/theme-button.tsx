'use client'

import { useTranslations } from 'next-intl'

import { findMiddle } from '@/lib/find-middle'
import { isDark } from '@/lib/theme'

import { IconButton } from '../icon-button'

import { ThemeIcon } from './theme-icon'
import { useTheme } from './theme-provider'

export function ThemeButton() {
  const text = useTranslations('theme')
  const { theme, changeTheme } = useTheme()

  return (
    <IconButton
      label={text('switch')}
      Icon={ThemeIcon}
      onClick={(event) =>
        changeTheme(isDark(theme) ? 'light' : 'dark', findMiddle(event.currentTarget))
      }
    />
  )
}
