import { expect } from '@playwright/test'

import { test } from './english'
import { stateOf } from './people'

test.use({ storageState: stateOf('ece') })

test('a message that comes in appears on the open page', async ({ page }) => {
  const news = {
    id: '00000000-0000-4000-8000-000000000001',
    kind: 'new_follower',
    person: { username: 'kule', name: 'Kule Kahve', picture: null },
    song: null,
    playlist: null,
    is_read: false,
    created_at: new Date().toISOString(),
  }

  let items: (typeof news)[] = []

  await page.route('**/api/notifications/count', (route) =>
    route.fulfill({ json: { unread: items.length } }),
  )

  await page.route(/\/api\/notifications(\?|$)/, (route) =>
    route.fulfill({ json: { items, next: null } }),
  )

  await page.route('**/api/notifications/read', (route) => route.fulfill({ status: 204 }))

  await page.goto('/notifications')
  await expect(page.getByText('You have no notifications')).toBeVisible()

  items = [news]
  await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')))

  await expect(page.getByText('Kule Kahve started to follow you.')).toBeVisible()
})
