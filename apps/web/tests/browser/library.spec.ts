import { expect } from '@playwright/test'

import { test } from './english'
import { stateOf } from './people'

test.use({ storageState: stateOf('kule') })

test('a song with an unknown end can be made again, and a new problem is told at once', async ({
  page,
}) => {
  await page.route('**/api/songs/*/again', (route) =>
    route.fulfill({ status: 202, json: { state: 'failed', failure: 'harmful_text' } }),
  )

  await page.goto('/library?view=mine')

  await page
    .getByRole('listitem')
    .filter({ hasText: 'It did not work this time. Try again.' })
    .getByRole('button', { name: 'Make it again: New song' })
    .click()

  await expect(page.getByText('We cannot make a song from this text.')).toBeVisible()
  await expect(page.getByText('is being made again')).toBeHidden()
})
