import type { PlaywrightWorkerOptions, ViewportSize } from '@playwright/test'

type BrowserName = PlaywrightWorkerOptions['browserName']

export const phone: ViewportSize = { width: 375, height: 812 }

export const desktop: ViewportSize = { width: 1440, height: 900 }

export const layoutSizes: Record<BrowserName, ViewportSize[]> = {
  chromium: [
    { width: 320, height: 568 },
    phone,
    { width: 430, height: 932 },
    { width: 844, height: 390 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    desktop,
    { width: 1920, height: 1080 },
  ],
  firefox: [phone, desktop],
  webkit: [phone, desktop],
}

export const accessSizes: Record<BrowserName, ViewportSize[]> = {
  chromium: [phone, desktop],
  firefox: [],
  webkit: [],
}
