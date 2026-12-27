export const themes = ['light', 'dark', 'system'] as const

export type Theme = (typeof themes)[number]

export const themeCookie = 'theme'

const oneYear = 365 * 24 * 60 * 60

export function readTheme(saved: string | undefined): Theme {
  return themes.find((theme) => theme === saved) ?? 'system'
}

export function saveTheme(theme: Theme) {
  document.cookie = `${themeCookie}=${theme}; path=/; max-age=${oneYear}; samesite=lax`
}

export function isDark(theme: Theme): boolean {
  return theme === 'system'
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : theme === 'dark'
}
