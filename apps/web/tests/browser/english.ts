import type { BrowserContext } from '@playwright/test'

import { test as base } from './returning'

export function chooseEnglish(context: BrowserContext, url: string | undefined) {
  return context.addCookies([{ name: 'language', value: 'en', url }])
}

export const test = base.extend({
  context: async ({ context, baseURL }, runTest) => {
    await chooseEnglish(context, baseURL)

    await runTest(context)
  },
})
