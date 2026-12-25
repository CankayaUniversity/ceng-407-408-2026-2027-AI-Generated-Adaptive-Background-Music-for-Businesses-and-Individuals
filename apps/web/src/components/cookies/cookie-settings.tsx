'use client'

import { useTranslations } from 'next-intl'
import { use } from 'react'

import { chooseButtonClass } from '../button-class'

import { OpenCookieSettings } from './cookie-provider'

export function CookieSettings({ className }: { className?: string }) {
  const text = useTranslations('cookies')
  const open = use(OpenCookieSettings)

  if (!open) {
    throw new Error('CookieSettings needs CookieProvider')
  }

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      className={className ?? chooseButtonClass()}
      onClick={open}
    >
      {text('title')}
    </button>
  )
}
