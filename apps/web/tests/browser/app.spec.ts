import { expect } from '@playwright/test'

import { test } from './english'
import { mainMenu } from './navigation'
import { stateOf } from './people'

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

test('a guest can return after login and has no member controls', async ({ page }) => {
  await page.goto('/help')

  const bar = page.getByRole('banner')
  const login = bar.getByRole('link', { name: 'Log in' })

  await expect(bar.getByRole('link', { name: 'Zonedio' })).toHaveAttribute('href', '/')
  await expect(login).toHaveAttribute('href', '/login?next=%2Fhelp')

  for (const name of ['Search', 'Account menu', 'Notifications']) {
    await expect(bar.getByRole('button', { name: new RegExp(`^${name}(,|$)`) })).toHaveCount(0)
  }
})

test.describe('a signed-in person', () => {
  test.use({ storageState: stateOf('kule') })

  test('the menu marks the open page', async ({ page }) => {
    await page.goto('/explore')

    const current = mainMenu(page).getByRole('link', { name: 'Explore', exact: true })

    await expect(current).toHaveAttribute('aria-current', 'page')
    await page.getByRole('banner').getByRole('link', { name: 'Zonedio' }).click()
    await expect(page).toHaveURL('/home')
    await expect(current).not.toHaveAttribute('aria-current')
  })
})

const pagesForMembers = [
  '/home',
  '/settings',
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
