import { expect } from '@playwright/test'

import { test } from './english'
import { stateOf } from './people'
import { adminArea } from './visitors'

test.describe('reporting a problem', () => {
  test.use({ storageState: stateOf('ece') })

  test('only a copyright report needs a description', async ({ page }) => {
    await page.goto('/profile/kule')
    await page.getByRole('button', { name: 'Report', exact: true }).click()

    const send = page.getByRole('button', { name: 'Send the report' })
    const description = page.getByLabel('Describe the problem')

    await page.getByRole('radio', { name: 'Copyright violation' }).check()
    await expect(description).toHaveAccessibleDescription(/Required/)
    await expect(send).toBeDisabled()

    await description.fill('   ')
    await expect(send).toBeDisabled()

    await page.getByRole('radio', { name: 'Spam' }).check()
    await expect(send).toBeEnabled()

    await page.getByRole('radio', { name: 'Copyright violation' }).check()
    await expect(send).toBeDisabled()

    await description.fill('My song Rain was used without permission.')
    await expect(send).toBeEnabled()
  })
})

test.describe('decided reports', () => {
  test.use({ storageState: stateOf('mert') })

  test('a moderator can restore a hidden playlist after confirming', async ({ page }) => {
    const id = '00000000-0000-4000-8000-000000000001'
    const time = new Date().toISOString()

    const report = {
      id,
      kind: 'playlist',
      playlist: { id: '00000000-0000-4000-8000-000000000002', title: 'Quiet evening' },
      song: null,
      person: null,
      reporter: { name: 'Ece', username: 'ece', picture: null },
      reason: 'spam',
      words: '',
      created_at: time,
      decided_at: time,
      decision: 'hide',
    }

    await page.route(/\/api\/reports(\?|$)/, (route) => {
      const query = new URL(route.request().url()).searchParams
      const items = query.get('is_open') === 'false' ? [report] : []

      return route.fulfill({ json: { items, next: null } })
    })

    await page.route(`**/api/reports/${id}/decision`, (route) => {
      expect(route.request().postDataJSON()).toEqual({ decision: 'show' })
      report.decision = 'show'

      return route.fulfill({ status: 204 })
    })

    await page.goto(`${adminArea}/reports`)
    await page.getByRole('radio', { name: 'Decided' }).check()
    await page.getByRole('button', { name: 'Show again' }).click()

    const confirmation = page.getByRole('alertdialog', { name: 'Show this content again?' })

    await confirmation.getByRole('button', { name: 'Show again' }).click()
    await expect(page.getByText('Restored', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Show again' })).toHaveCount(0)
  })
})
