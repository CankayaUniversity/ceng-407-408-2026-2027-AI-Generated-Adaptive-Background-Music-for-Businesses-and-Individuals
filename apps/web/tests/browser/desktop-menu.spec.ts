import { expect } from '@playwright/test'

import { test } from './english'
import { mainMenu, sideLibrary } from './navigation'
import { stateOf } from './people'
import { playlists } from './visitors'

test('the menu stays in its place and only the content scrolls', async ({ page }) => {
  await page.goto('/help')

  const content = page.getByRole('main')
  const lastCard = content.locator('section').last()

  await lastCard.scrollIntoViewIfNeeded()

  await expect(lastCard).toBeInViewport()

  expect(await content.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)

  expect(
    await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight),
  ).toBeLessThanOrEqual(0)

  await expect(mainMenu(page)).toBeInViewport()
  await expect(sideLibrary(page)).toBeInViewport()
})

test('guests can sign up from the top bar and the side library', async ({ page }) => {
  await page.goto('/help')

  for (const area of [page.getByRole('banner'), sideLibrary(page)]) {
    const link = area.getByRole('link', { name: 'Create an account' })

    await expect(link).toBeVisible()
    await expect(link).toHaveAttribute('href', '/sign-up')
  }
})

test.describe('a signed-in person', () => {
  test.use({ storageState: stateOf('kule') })

  test('the side library opens liked songs and playlists', async ({ page }) => {
    await page.goto('/home')

    const library = sideLibrary(page)
    const playlist = library.getByRole('link', { name: /^Yeni Liste/ })

    await library.getByRole('link', { name: /^Liked songs/ }).click()
    await expect(page).toHaveURL('/library?view=liked')
    await expect(page.getByRole('tab', { name: 'Liked', selected: true })).toBeVisible()

    await playlist.click()
    await expect(page).toHaveURL(playlists.emptyOfKule)
    await expect(playlist).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('heading', { level: 1, name: 'Yeni Liste' })).toBeVisible()
  })
})
