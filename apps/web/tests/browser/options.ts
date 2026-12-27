import { expect, type Page } from '@playwright/test'

export async function openOptions(page: Page) {
  const options = page.getByRole('dialog', { name: 'Options' })

  await expect(async () => {
    await page.getByRole('button', { name: 'Options', exact: true }).click({ timeout: 1000 })
    await expect(options).toBeVisible({ timeout: 1000 })
  }).toPass()

  return options
}
