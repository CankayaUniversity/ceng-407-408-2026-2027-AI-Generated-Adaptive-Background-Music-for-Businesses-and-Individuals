import { expect } from '@playwright/test'

import { test } from './english'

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

  await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeInViewport()
})
