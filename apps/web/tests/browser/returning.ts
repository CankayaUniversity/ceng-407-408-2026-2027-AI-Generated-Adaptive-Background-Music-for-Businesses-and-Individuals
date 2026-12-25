import { test as base, type BrowserContext } from '@playwright/test'

import { chooseAll, writeChoiceCookie } from '../../src/lib/cookie-record'

export function rememberChoices(context: BrowserContext) {
  const url = base.info().project.use.baseURL

  return context.addCookies([{ ...writeChoiceCookie(chooseAll(true)), url }])
}

export const test = base.extend({
  context: async ({ context }, runTest) => {
    await rememberChoices(context)

    await runTest(context)
  },
})
