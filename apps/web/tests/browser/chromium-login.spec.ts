import { expect } from '@playwright/test'

import { password } from './people'
import { test } from './returning'

test('the password and sign-up links share a row', async ({ page }) => {
  await page.goto('/login')
  await page.evaluate(() => document.fonts.ready)

  const main = page.getByRole('main')
  const forgot = main.getByRole('link', { name: 'Şifremi unuttum' })
  const signUp = main.getByRole('link', { name: 'Hesap aç' })

  await expect(forgot).toHaveAttribute('href', '/forgot-password')
  await expect(signUp).toHaveAttribute('href', '/sign-up')

  const positions = await forgot
    .or(signUp)
    .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().top))

  expect(positions).toHaveLength(2)
  expect(positions[0]).toBe(positions[1])
})

test('a wrong password shows a message and the right one opens the app', async ({ page }) => {
  await page.goto('/login?next=/library')

  const button = page.getByRole('main').getByRole('button', { name: 'Giriş yap' })
  const field = page.getByLabel('Şifre', { exact: true })

  await page.getByLabel('E-posta adresi').fill('deniz@example.com')
  await field.fill('not the password')
  await button.click()

  await expect(page.getByRole('main').getByRole('alert')).toContainText('yanlış')
  await expect(page).toHaveURL('/login?next=/library')

  await field.fill(password)
  await button.click()

  await expect(page).toHaveURL('/library')
  await expect(page.getByRole('heading', { level: 1, name: 'Kitaplık' })).toBeVisible()
})
