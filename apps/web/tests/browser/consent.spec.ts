import { expect } from '@playwright/test'

import { test } from './english'
import { stateOf } from './people'

test.use({ storageState: stateOf('mert') })

test('the page asks before the first photo and offers words', async ({ page }) => {
  await page.goto('/mood')

  await expect(page.getByText('example.com')).toBeVisible()
  await expect(page.getByLabel(/drop a photo here/i)).toBeHidden()

  await page.getByRole('button', { name: 'Describe in words' }).click()
  await expect(page.getByRole('textbox', { name: 'Describe the room' })).toBeVisible()
})
