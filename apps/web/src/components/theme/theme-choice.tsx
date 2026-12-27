'use client'

import { ComputerDesktopIcon, MoonIcon, SunIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useRef } from 'react'

import { findMiddle } from '@/lib/find-middle'
import { themes } from '@/lib/theme'

import { ChoiceGroup } from '../choice-group'

import { useTheme } from './theme-provider'

const icons = { light: SunIcon, dark: MoonIcon, system: ComputerDesktopIcon }

export function ThemeChoice() {
  const text = useTranslations('theme')
  const { theme, changeTheme } = useTheme()
  const group = useRef<HTMLDivElement>(null)

  const choices = themes.map((value) => {
    const Icon = icons[value]

    return { value, label: text(value), icon: <Icon aria-hidden="true" /> }
  })

  return (
    <div ref={group}>
      <ChoiceGroup
        label={text('label')}
        look="segments"
        choices={choices}
        value={theme}
        onChange={(next) => {
          if (group.current) {
            changeTheme(next, findMiddle(group.current.querySelector(':focus') ?? group.current))
          }
        }}
      />
    </div>
  )
}
