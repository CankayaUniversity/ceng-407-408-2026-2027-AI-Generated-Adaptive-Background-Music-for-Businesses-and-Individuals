import { expect } from '@playwright/test'

import { password } from './people'
import { test } from './returning'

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
