import { expect } from '@playwright/test'

import { test } from './english'

test('a guest can reach the copyright contact from the footer', async ({ page }) => {
  await page.goto('/')

  const footer = page.getByRole('contentinfo')

  await footer.getByRole('link', { name: 'Report a copyright issue' }).click()
  await expect(page).toHaveURL('/copyright#complaint')

  await expect(page.locator('#complaint').getByRole('link')).toHaveAttribute(
    'href',
    'mailto:iletisim@example.com',
  )
})
