import { expect } from '@playwright/test'

import { test } from './english'
import { stateOf } from './people'

test('the login says what is missing and what is wrong', async ({ page }) => {
  await page.route('**/api/auth/login', (route) =>
    route.fulfill({
      status: 401,
      json: { code: 'wrong_login', message: 'The email address or the password is wrong.' },
    }),
  )

  await page.goto('/login')

  const email = page.getByLabel('Email address')
  const button = page.getByRole('main').getByRole('button', { name: 'Log in' })

  await expect(async () => {
    await button.click()
    await expect(page.getByText('Enter your password.')).toBeVisible({ timeout: 1000 })
  }).toPass()

  await expect(email).toBeFocused()

  await email.fill('kule@example.com')
  await page.getByLabel('Password', { exact: true }).fill('not the password')
  await button.click()

  await expect(page.getByText('The email address or the password is wrong.')).toBeVisible()
})

test('an old link offers a new one', async ({ page }) => {
  await page.route('**/api/auth/sign-up-links/open', (route) =>
    route.fulfill({ status: 410, json: { code: 'link_ended', message: 'The link is too old.' } }),
  )

  await page.goto('/sign-up#an-old-link')

  await expect(
    page.getByRole('heading', { name: 'This link does not work any more' }),
  ).toBeVisible()

  await expect(page.getByRole('button', { name: 'Ask for a new link' })).toBeVisible()
})

test('a new account needs a long password, the age and the terms', async ({ page }) => {
  await page.route('**/api/auth/sign-up-links/open', (route) =>
    route.fulfill({ json: { email: 'kule@example.com' } }),
  )

  await page.goto('/sign-up#a-new-link')

  await expect(page.getByLabel('Email address')).toHaveValue('kule@example.com')

  await page.getByLabel('Password', { exact: true }).fill('short')
  await page.getByRole('button', { name: 'Create an account' }).click()

  await expect(page.getByText('Your password needs 10 characters or more.')).toBeVisible()
  await expect(page.getByText('You must be 18 or older to have an account.')).toBeVisible()
  await expect(page.getByText('You must accept the terms to have an account.')).toBeVisible()

  await expect(page.getByRole('main').getByRole('link', { name: 'terms of use' })).toHaveAttribute(
    'href',
    '/terms',
  )

  await page.route('**/api/auth/sign-up', (route) =>
    route.fulfill({ status: 410, json: { code: 'link_ended', message: 'The link is too old.' } }),
  )

  await page.getByLabel('Your name or the name of your place').fill('Kule')
  await page.getByLabel('Password', { exact: true }).fill('a longer password')
  await page.getByRole('checkbox', { name: /18 or older/ }).check()
  await page.getByRole('checkbox', { name: /terms of use/ }).check()

  const signup = page.waitForRequest('**/api/auth/sign-up')

  await page.getByRole('button', { name: 'Create an account' }).click()

  const body: unknown = (await signup).postDataJSON()

  expect(body).toMatchObject({ accepted_terms: '2026-12-25', is_adult: true })
  expect(body).not.toHaveProperty('accepts_terms')
})

test('the settings send a visitor to the login and back', async ({ page }) => {
  for (const address of ['/settings', '/settings/profile', '/onboarding']) {
    await page.goto(address)

    await expect(page).toHaveURL(`/login?next=${encodeURIComponent(address)}`)
  }
})

test.describe('a signed-in person', () => {
  test.use({ storageState: stateOf('ece') })

  test('sees a wrong current password at its own field', async ({ page }) => {
    await page.route('**/api/auth/password', (route) =>
      route.fulfill({
        status: 422,
        json: { code: 'wrong_password', message: 'The password is not correct. Try again.' },
      }),
    )

    await page.goto('/settings')

    const current = page.getByLabel('Current password')

    await expect(async () => {
      await page.getByRole('button', { name: 'Change the password' }).click()
      await expect(current).toBeVisible({ timeout: 1000 })
    }).toPass()

    await current.fill('not the password')
    await page.getByLabel('New password').fill('another good password')
    await page.getByRole('button', { name: 'Save the password' }).click()

    await expect(current).toHaveAccessibleDescription('The password is not correct. Try again.')
  })
})
