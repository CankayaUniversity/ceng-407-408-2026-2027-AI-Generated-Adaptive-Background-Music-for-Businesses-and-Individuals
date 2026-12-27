import { expect, test, type Page } from '@playwright/test'

import { chooseEnglish } from './english'
import { openPanel } from './navigation'
import { stateOf } from './people'

const preferences = { name: 'Cookie preferences' }

async function search(page: Page, words: string) {
  const panel = await openPanel(page, 'Search')
  const field = panel.getByRole('searchbox')

  await field.fill(` ${words} `)
  await field.press('Enter')
  await expect(field).toHaveValue(words)

  await panel.getByRole('button', { name: 'Close window' }).click()
  await expect(panel).toBeHidden()
}

function savedSearches(page: Page) {
  return page.evaluate(() =>
    Object.keys(localStorage)
      .filter((key) => key.startsWith('recent searches of '))
      .map((key) => localStorage.getItem(key)),
  )
}

test('a Turkish visitor can decline and reopen the choice on the cookie page', async ({ page }) => {
  const name = 'Çerez tercihleri'
  const banner = page.getByRole('region', { name })

  await page.goto('/')

  await expect(banner.getByRole('link')).toHaveAttribute('href', '/cookies')
  await expect(banner.getByRole('button', { name: 'Tümünü kabul et' })).toBeVisible()
  await expect(banner.getByRole('button', { name: 'Özelleştir' })).toBeVisible()

  await banner.getByRole('button', { name: 'İsteğe bağlıları reddet' }).click()
  await expect(banner).toBeHidden()

  await page.goto('/cookies')
  await page.getByRole('main').getByRole('button', { name }).click()

  const dialog = page.getByRole('dialog', { name })

  await expect(dialog.getByRole('switch', { name: 'Arama geçmişi' })).toBeChecked({
    checked: false,
  })

  await page.keyboard.press('Escape')

  await expect(dialog).toBeHidden()
  await expect(banner).toBeHidden()
})

test.describe('in English', () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await chooseEnglish(context, baseURL)
  })

  test('accept all remembers all three optional choices', async ({ page }) => {
    const banner = page.getByRole('region', preferences)

    await page.goto('/')

    const other = await page.context().newPage()
    const otherBanner = other.getByRole('region', preferences)

    await other.goto('/privacy')
    await expect(otherBanner).toBeVisible()

    await banner.getByRole('button', { name: 'Accept all' }).click()
    await expect(otherBanner).toBeHidden()
    await other.close()
    await expect(banner).toBeHidden()

    await page.goto('/cookies')
    await page.getByRole('main').getByRole('button', preferences).click()

    const dialog = page.getByRole('dialog', preferences)

    for (const name of ['Playback on this device', 'Search history', 'Song plan edits']) {
      await expect(dialog.getByRole('switch', { name })).toBeChecked()
    }
  })

  test.describe('signed in', () => {
    test.use({ storageState: stateOf('ece') })

    test('searches stay on the device only from opt in until withdrawal', async ({ page }) => {
      const banner = page.getByRole('region', preferences)
      const dialog = page.getByRole('dialog', preferences)
      const history = dialog.getByRole('switch', { name: 'Search history' })

      await page.goto('/home')
      await expect(banner).toBeVisible()

      await search(page, 'piano')
      expect(await savedSearches(page)).toEqual([])

      await banner.getByRole('button', { name: 'Customize' }).click()
      await expect(history).toBeChecked({ checked: false })

      await history.click()
      await dialog.getByRole('button', { name: 'Save preferences' }).click()
      await expect(dialog).toBeHidden()
      await expect(banner).toBeHidden()

      await search(page, 'jazz')
      expect(await savedSearches(page)).toEqual([JSON.stringify(['jazz'])])

      await page.goto('/settings')
      await page.getByRole('main').getByRole('button', preferences).click()

      await expect(history).toBeChecked()
      await expect(dialog.getByRole('switch', { checked: true })).toHaveCount(1)

      await dialog.getByRole('button', { name: 'Reject optional' }).click()
      await expect(dialog).toBeHidden()
      expect(await savedSearches(page)).toEqual([])

      await search(page, 'bass')
      await expect(banner).toBeHidden()
      expect(await savedSearches(page)).toEqual([])
    })
  })
})
