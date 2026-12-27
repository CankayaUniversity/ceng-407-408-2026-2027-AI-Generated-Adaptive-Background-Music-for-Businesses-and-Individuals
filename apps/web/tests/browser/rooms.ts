import type { Page } from '@playwright/test'

export const quietRoom = {
  valence: 0.4,
  texture: -0.5,
  energy: -0.3,
  activity: 'quiet',
  name: 'Warm calm',
  summary: 'A small warm room.',
  tags: ['warm', 'wooden'],
  saved_id: null,
  level: 'quiet',
  new_results: [],
}

const company = { purpose: 'photo', name: 'example.com' }

export async function answerForRooms(page: Page) {
  await page.route('**/api/site', (route) =>
    route.fulfill({ json: { operator: 'Team', contact_email: null, companies: [company] } }),
  )

  await page.route('**/api/users/me', (route) =>
    route.fulfill({ json: { preferences: { allows_photos: true } } }),
  )

  await page.route(/\/api\/moods(\?|$)/, (route) =>
    route.fulfill({ json: { items: [], next: null } }),
  )

  await page.route('**/api/songs/closest?*', (route) => route.fulfill({ json: [] }))
}

export async function openMoodPage(page: Page) {
  await answerForRooms(page)
  await page.goto('/mood')

  const savedConsent = page.waitForResponse('**/api/users/me')

  await page.getByRole('button', { name: 'I agree' }).click()
  await savedConsent
}
