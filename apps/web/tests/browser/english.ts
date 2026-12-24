import { test as base } from '@playwright/test'

export const test = base.extend({
  context: async ({ context, baseURL }, runTest) => {
    await context.addCookies([{ name: 'language', value: 'en', url: baseURL }])

    await runTest(context)
  },
})
