'use client'

import { barColors, type BarArea } from '@/lib/bar-colors'

import { useTheme } from './theme-provider'

export function BarColor({ area }: { area: BarArea }) {
  const { theme } = useTheme()
  const { light, dark } = barColors[area]

  if (theme !== 'system') {
    return <meta name="theme-color" content={barColors[area][theme]} />
  }

  return (
    <>
      <meta name="theme-color" media="(prefers-color-scheme: light)" content={light} />

      <meta name="theme-color" media="(prefers-color-scheme: dark)" content={dark} />
    </>
  )
}
