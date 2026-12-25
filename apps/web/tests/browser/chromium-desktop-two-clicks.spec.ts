import { expect, test, type Page } from '@playwright/test'

import { makeSong, planSongs } from './new-song'
import { stateOf } from './people'

test.use({ storageState: stateOf('mert') })

async function countOwnSongs(page: Page) {
  await page.goto('/library?view=mine')

  const tab = page.getByRole('tab', { name: /^Şarkılarım \(\d+\)$/ })

  return Number(/\d+/.exec(await tab.innerText())?.[0])
}

test('two clicks make one song', async ({ page }) => {
  const before = await countOwnSongs(page)

  await page.goto('/create')

  const title = await planSongs(page, '5 şarkı planla')

  await makeSong(page, title, 2)

  expect(await countOwnSongs(page)).toBe(before + 1)
})
