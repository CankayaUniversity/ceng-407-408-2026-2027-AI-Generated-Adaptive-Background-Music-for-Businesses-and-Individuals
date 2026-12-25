'use client'

import { Toaster } from 'sonner'

const offset = { top: 'calc(1rem + env(safe-area-inset-top))' }
const phoneOffset = { top: 'calc(3.75rem + env(safe-area-inset-top))', left: '1rem', right: '1rem' }

export function Messages() {
  return (
    <Toaster
      position="top-center"
      offset={offset}
      mobileOffset={phoneOffset}
      style={{ fontFamily: 'inherit' }}
    />
  )
}
