import { expect, type Page } from '@playwright/test'

import { makeSong, planSongs } from './new-song'
import { stateOf } from './people'
import { test } from './returning'

test.use({ storageState: stateOf('mert') })

async function countOwnSongs(page: Page) {
  await page.goto('/library?view=mine')

  const panel = page.getByRole('tabpanel', { name: 'Şarkılarınız' })
  const empty = panel.getByRole('heading', { name: 'Henüz şarkı yok' })
  const first = panel.getByRole('listitem').first()

  await expect(first.or(empty)).toBeVisible()

  if (await empty.isVisible()) {
    return 0
  }

  await expect(first).toHaveAttribute('aria-setsize', /^[1-9]\d*$/)

  return Number(await first.getAttribute('aria-setsize'))
}

test('two clicks make one song', async ({ page }) => {
  const before = await countOwnSongs(page)

  await page.goto('/create')

  const title = await planSongs(page, '5 şarkı planla')

  await makeSong(page, title, 2)

  expect(await countOwnSongs(page)).toBe(before + 1)
})
