'use client'

import { useTranslations } from 'next-intl'
import { createContext, useState, type ReactNode } from 'react'

import { useCookiePreferences } from '@/lib/cookie-preferences'

import { Dialog } from '../dialog'

import { CookieBanner } from './cookie-banner'
import { CookieOptions } from './cookie-options'

export const OpenCookieSettings = createContext<(() => void) | null>(null)

export function CookieProvider({ children }: { children: ReactNode }) {
  const text = useTranslations('cookies')
  const choices = useCookiePreferences()
  const [isOpen, setOpen] = useState(false)
  const open = () => setOpen(true)

  return (
    <OpenCookieSettings value={open}>
      {children}

      {choices === null && <CookieBanner isOpen={isOpen} onCustomize={open} />}

      <Dialog
        title={text('title')}
        description={text('description')}
        isOpen={isOpen}
        onOpenChange={setOpen}
      >
        <CookieOptions saved={choices} onSaved={() => setOpen(false)} />
      </Dialog>
    </OpenCookieSettings>
  )
}
