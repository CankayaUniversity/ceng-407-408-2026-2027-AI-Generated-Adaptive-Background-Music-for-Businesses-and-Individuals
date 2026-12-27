import { expect } from '@playwright/test'

import { test } from './english'
import { openPanel } from './navigation'
import { stateOf } from './people'

test.use({ storageState: stateOf('ece') })

test('the bell returns upright while hovered', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/home')

  const bell = page.getByRole('button', { name: /^Notifications/ })
  const parts = bell.locator('svg path')

  await expect(parts).toHaveCount(2)

  await expect(async () => {
    await bell.hover()

    await expect
      .poll(() => bell.evaluate((button) => button.getAnimations({ subtree: true }).length))
      .toBe(0)

    expect(await bell.evaluate((button) => button.matches(':hover'))).toBe(true)
  }).toPass()

  for (const part of await parts.all()) {
    await expect(part).toHaveCSS('transform', 'none')
  }
})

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

  const panel = await openPanel(page, 'Notifications')
  const follower = panel.getByRole('link', { name: /Kule Kahve started to follow you/ })

  await expect(follower).toHaveAttribute('href', '/profile/kule')
  await follower.click()
  await expect(page).toHaveURL('/profile/kule')
})

test('report outcomes and older messages appear together', async ({ page }) => {
  const song = { id: '00000000-0000-4000-8000-000000000010', title: 'Rain' }

  const items = [
    { kind: 'report_accepted', song },
    { kind: 'report_refused', song: null },
    { kind: 'content_hidden', song },
    { kind: 'content_shown', song },
    { kind: 'question_read', song: null },
    { kind: 'report_decided', song: null },
  ].map((item, index) => ({
    ...item,
    id: `00000000-0000-4000-8000-00000000000${index}`,
    person: null,
    playlist: null,
    is_read: true,
    created_at: new Date().toISOString(),
  }))

  await page.route(/\/api\/notifications(\?|$)/, (route) =>
    route.fulfill({ json: { items, next: null } }),
  )

  await page.goto('/notifications')

  await expect(page.getByText('We took action on your report about “Rain”.')).toBeVisible()
  await expect(page.getByText('We declined your report.')).toBeVisible()
  await expect(page.getByText('Our team read your question.')).toBeVisible()
  await expect(page.getByText('We looked at the message that you sent.')).toBeVisible()
  await expect(page.getByRole('link', { name: /We hid “Rain”/ })).toHaveAttribute('href', '/help')

  await expect(page.getByRole('link', { name: /We lifted the restriction/ })).toHaveAttribute(
    'href',
    `/song/${song.id}`,
  )
})
