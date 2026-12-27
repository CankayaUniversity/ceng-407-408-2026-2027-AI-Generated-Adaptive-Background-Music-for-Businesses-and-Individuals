export const barColors = {
  main: { light: '#eef3f9', dark: '#101a26' },
  landing: { light: '#ffffff', dark: '#101a26' },
  account: { light: '#eef3f9', dark: '#101a26' },
} as const

export type BarArea = keyof typeof barColors

export const startColor = '#00205f'
