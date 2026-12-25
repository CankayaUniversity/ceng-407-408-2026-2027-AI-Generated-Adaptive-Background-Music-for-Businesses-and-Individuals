import { expect } from '@playwright/test'

import { test } from './english'
import { stateOf } from './people'

test.use({ storageState: stateOf('kule') })

const menuOfAPhone = [
  ['Home', '/home'],
  ['Search', '/search'],
  ['Mood', '/mood'],
  ['Generate', '/create'],
  ['Library', '/library'],
] as const

const menuAtTheSide = [
  ['Home', '/home'],
  ['Search', '/search'],
  ['Explore', '/explore'],
  ['Library', '/library'],
  ['Listening history', '/history'],
  ['Notifications', '/notifications'],
  ['Generate', '/create'],
  ['Mood analysis', '/mood'],
  ['Help', '/help'],
] as const

test('each entry of the menu opens its page', async ({ page, viewport }) => {
  const entries = (viewport?.width ?? 0) < 768 ? menuOfAPhone : menuAtTheSide

  await page.goto('/profile/kule')

  for (const [name, address] of entries) {
    const entry = page
      .getByRole('navigation', { name: 'Main menu' })
      .getByRole('link', { name: new RegExp(`^${name}`) })

    await entry.click()

    await expect(page).toHaveURL(address)
    await expect(entry).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }
})

test('the page is at the same place after a step back', async ({ page }) => {
  await page.goto('/home')

  const content = page.getByRole('main')
  const lastCard = content.locator('section').last()

  await expect(content.getByRole('heading', { name: 'Your songs' })).toBeVisible()
  await expect(lastCard).not.toBeInViewport()

  await lastCard.scrollIntoViewIfNeeded()
  await expect(lastCard).toBeInViewport()

  await page
    .getByRole('navigation', { name: 'Main menu' })
    .getByRole('link', { name: 'Library' })
    .click()

  await expect(page.getByRole('heading', { level: 1, name: 'Library' })).toBeInViewport()

  await page.goBack()

  await expect(page).toHaveURL('/home')
  await expect(lastCard).toBeInViewport()
})
