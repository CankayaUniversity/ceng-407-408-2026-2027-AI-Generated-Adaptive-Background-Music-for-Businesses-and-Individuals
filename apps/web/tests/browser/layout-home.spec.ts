import { expect, test, type Locator } from '@playwright/test'

import { findHiddenWidth } from './hidden-width'
import { stateOf } from './people'
import { layoutSizes } from './sizes'

test.use({ storageState: stateOf('kule') })

function measure(cards: Locator) {
  return cards.evaluateAll((elements) =>
    elements.map((element) => {
      const { top, height } = element.getBoundingClientRect()

      return { top: Math.round(top), height: Math.round(height) }
    }),
  )
}

test('cards in one row have the same height at each size', async ({ browserName, page }) => {
  await page.goto('/home')

  const main = page.getByRole('main')
  const cards = main.getByRole('article')

  await expect(page.getByRole('heading', { name: 'Sizin için' })).toBeVisible()
  await expect(main.getByRole('button', { name: /^Çal: / }).first()).toBeInViewport()

  for (const size of layoutSizes[browserName]) {
    await test.step(`${size.width}x${size.height}`, async () => {
      await page.setViewportSize(size)

      expect(await findHiddenWidth(page)).toBe(0)

      const boxes = await measure(cards)

      const uneven = boxes.filter((box) =>
        boxes.some((other) => other.top === box.top && other.height !== box.height),
      )

      expect(boxes.length).toBeGreaterThan(4)
      expect(uneven).toEqual([])
    })
  }
})

const mood = {
  activity: 'quiet',
  created_at: '2026-12-01T10:00:00Z',
  energy: 0.2,
  place: 'Mahalle kahvesi',
  name: 'Sakin',
  source: 'photo',
  summary: 'Sakin bir kafe.',
  tags: ['sakin'],
  texture: 0.1,
  valence: 0.4,
}

const quietHome = {
  from_people_you_follow: [],
  last_mood: { ...mood, id: 'mood 0' },
  made_for_you: [],
  popular_songs: [],
  recently_played: [],
  your_songs: [],
}

test('a day with many moods fits each size', async ({ browserName, page }) => {
  const items = Array.from({ length: 24 }, (_, place) => ({ ...mood, id: `mood ${place}` }))

  await page.route('**/api/home', (route) => route.fulfill({ json: quietHome }))
  await page.route(/\/api\/moods(\?|$)/, (route) => route.fulfill({ json: { items, next: null } }))
  await page.goto('/home')

  await expect(page.getByRole('figure').getByRole('listitem')).toHaveCount(items.length)

  for (const size of layoutSizes[browserName]) {
    await page.setViewportSize(size)

    expect(await findHiddenWidth(page), `${size.width}x${size.height}`).toBeLessThanOrEqual(0)
  }
})
