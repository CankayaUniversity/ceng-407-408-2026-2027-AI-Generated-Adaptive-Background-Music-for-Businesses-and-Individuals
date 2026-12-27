import { expect, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'

import { test } from './english'
import { openPanel } from './navigation'
import { stateOf } from './people'

test.use({ storageState: stateOf('ece') })

const newest = '2026-12-24T18:30:00.123456Z'

function makeNews(kind: string, createdAt: string) {
  return {
    id: randomUUID(),
    kind,
    person: null,
    song: null,
    playlist: null,
    is_read: true,
    created_at: createdAt,
  }
}

const shown = [
  makeNews('question_read', newest),
  makeNews('report_refused', '2026-12-23T18:30:00.000000Z'),
]

const later = makeNews('report_accepted', '2026-12-24T18:31:00.000000Z')

const problem = { status: 503, json: { code: 'unexpected', message: 'Try again later.' } }

async function answerForNews(page: Page, status: number, itemsAfterwards: typeof shown | null) {
  const times: (string | null)[] = []
  let items: typeof shown | null = shown

  await page.route('**/api/notifications/count', (route) => route.fulfill({ json: { unread: 0 } }))

  await page.route(/\/api\/notifications(\?|$)/, (route) => {
    if (route.request().method() === 'GET') {
      return items ? route.fulfill({ json: { items, next: null } }) : route.fulfill(problem)
    }

    times.push(new URL(route.request().url()).searchParams.get('until'))
    items = itemsAfterwards

    return status === 204 ? route.fulfill({ status }) : route.fulfill(problem)
  })

  return times
}

test('a person clears the messages on the page', async ({ page }) => {
  const times = await answerForNews(page, 204, [])

  await page.goto('/notifications')

  const main = page.getByRole('main')

  await expect(main.getByRole('listitem')).toHaveCount(2)
  await main.getByRole('button', { name: 'Clear' }).click()

  await expect(main.getByText('You have no notifications')).toBeVisible()
  await expect(page.getByText('Your notifications are cleared.')).toBeVisible()
  await expect(main.getByRole('button', { name: 'Clear' })).toBeHidden()
  await expect(main.locator(':focus')).toContainText('You have no notifications')

  expect(times).toEqual([newest])
})

test('a person clears the messages in the panel with the keyboard', async ({ page }) => {
  await answerForNews(page, 204, [])
  await page.goto('/home')

  const panel = await openPanel(page, 'Notifications')

  await expect(panel.getByRole('listitem')).toHaveCount(2)
  await panel.getByRole('button', { name: 'Clear' }).press('Enter')

  await expect(panel.getByText('You have no notifications')).toBeVisible()
  await expect(panel.getByRole('button', { name: 'Clear' })).toBeHidden()

  await expect(panel.locator(':focus')).toHaveText('You have no notifications')

  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
})

test('a message that comes in while a person clears stays', async ({ page }) => {
  await answerForNews(page, 204, [later])
  await page.goto('/notifications')

  const main = page.getByRole('main')

  await main.getByRole('button', { name: 'Clear' }).click()

  await expect(main.getByText('We took action on your report.')).toBeVisible()
  await expect(main.getByRole('listitem')).toHaveCount(1)
})

test('cleared messages are gone also when the page cannot load the list again', async ({
  page,
}) => {
  await answerForNews(page, 204, null)
  await page.goto('/notifications')

  const main = page.getByRole('main')

  await main.getByRole('button', { name: 'Clear' }).click()

  await expect(page.getByText('Your notifications are cleared.')).toBeVisible()
  await expect(main.getByText('You have no notifications')).toBeVisible()
  await expect(main.getByRole('listitem')).toHaveCount(0)
})

test('the messages stay after a problem and the person reads why', async ({ page }) => {
  await answerForNews(page, 503, shown)
  await page.goto('/notifications')

  const main = page.getByRole('main')

  await main.getByRole('button', { name: 'Clear' }).click()

  await expect(page.getByText('Try again later.')).toBeVisible()
  await expect(main.getByRole('listitem')).toHaveCount(2)
  await expect(main.getByRole('button', { name: 'Clear' })).toBeEnabled()
})
