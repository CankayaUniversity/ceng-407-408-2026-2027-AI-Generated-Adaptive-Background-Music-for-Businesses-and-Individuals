import type { Viewport } from 'next'

export const barColors = {
  main: { light: '#ffffff', dark: '#19232f' },
  landing: { light: '#ffffff', dark: '#101a26' },
  account: { light: '#eef3f9', dark: '#101a26' },
} as const

export const startColor = '#00205f'

export function createBarColor(area: keyof typeof barColors): Viewport['themeColor'] {
  const { light, dark } = barColors[area]

  return [
    { media: '(prefers-color-scheme: light)', color: light },
    { media: '(prefers-color-scheme: dark)', color: dark },
  ]
}
