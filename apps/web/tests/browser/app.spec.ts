import { expect } from '@playwright/test'

import { test } from './english'

test('the page follows the chosen language', async ({ context, page }) => {
  await page.goto('/help')

  await expect(page.locator('html')).toHaveAttribute('lang', 'en')

  await context.clearCookies()
  await page.reload()

  await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
})

test('the API answers on the address of the web app', async ({ request }) => {
  const response = await request.get('/api/health')

  expect(await response.json()).toEqual({ status: 'ok' })
})

test('the menu marks the open page', async ({ page }) => {
  await page.goto('/help')

  await expect(
    page.getByRole('link', { name: 'Help', exact: true }).filter({ visible: true }),
  ).toHaveAttribute('aria-current', 'page')
})

const pagesForMembers = [
  '/home',
  '/search?words=jazz',
  '/explore',
  '/library?view=liked',
  '/history',
  '/notifications',
  '/create',
  '/mood',
  '/profile',
]

for (const address of pagesForMembers) {
  test(`a guest who opens ${address} goes to the login and can come back`, async ({ page }) => {
    await page.goto(address)

    await expect(page).toHaveURL(`/login?${new URLSearchParams({ next: address })}`)
  })
}

test('a guest sees a public profile, but not the people around it', async ({ page }) => {
  await page.goto('/profile/kule')
  await page.getByRole('tab', { name: 'Followers' }).click()

  await expect(page).toHaveURL('/profile/kule?tab=followers')
  await expect(page.getByRole('heading', { name: 'This list is for members' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Follow', exact: true })).toBeVisible()
})
