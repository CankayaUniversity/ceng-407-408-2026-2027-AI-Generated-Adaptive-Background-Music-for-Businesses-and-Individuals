'use client'

import { createContext, use, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'

import { revealFrom, type Point } from '@/lib/reveal'
import { saveTheme, type Theme } from '@/lib/theme'

type ThemeChoice = {
  theme: Theme
  changeTheme: (theme: Theme, from: Point) => void
}

const ChosenTheme = createContext<ThemeChoice | null>(null)

type ThemeProviderProps = {
  first: Theme
  children: ReactNode
}

export function ThemeProvider({ first, children }: ThemeProviderProps) {
  const [theme, setTheme] = useState(first)

  function changeTheme(next: Theme, from: Point) {
    saveTheme(next)

    void revealFrom(from, () => {
      document.documentElement.dataset.theme = next

      flushSync(() => setTheme(next))
    })
  }

  return <ChosenTheme value={{ theme, changeTheme }}>{children}</ChosenTheme>
}

export function useTheme(): ThemeChoice {
  const choice = use(ChosenTheme)

  if (!choice) {
    throw new Error('useTheme needs a ThemeProvider.')
  }

  return choice
}
