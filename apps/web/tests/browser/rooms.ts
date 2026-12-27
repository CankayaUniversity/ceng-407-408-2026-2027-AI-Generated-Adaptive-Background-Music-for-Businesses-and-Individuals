import { expect, type Page } from '@playwright/test'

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

export async function answerForRooms(page: Page) {
  await page.route(/\/api\/moods(\?|$)/, (route) =>
    route.fulfill({ json: { items: [], next: null } }),
  )

  await page.route('**/api/songs/closest?*', (route) => route.fulfill({ json: [] }))
}

export async function savePhotoConsent(page: Page, isGiven: boolean) {
  const answer = await page.request.patch('/api/users/me', {
    data: { preferences: { allows_photos: isGiven } },
  })

  expect(answer.ok()).toBe(true)
}

export async function openMoodPage(page: Page) {
  await answerForRooms(page)
  await savePhotoConsent(page, true)
  await page.goto('/mood')

  await expect(page.getByText('The moods that you read appear here.')).toBeVisible()
  await expect(page.getByRole('main').getByRole('status')).toHaveCount(0)
}
