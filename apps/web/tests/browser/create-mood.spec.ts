import { expect } from '@playwright/test'

import { test } from './english'
import { openOptions } from './options'
import { stateOf } from './people'
import { answerForRooms } from './rooms'

test.use({ storageState: stateOf('ece') })

test('a mood bar shows a word from red to green and no number', async ({ page }) => {
  await answerForRooms(page)
  await page.goto('/create')

  const card = await openOptions(page)
  const valence = page.getByRole('slider', { name: 'Valence' })

  const word = (name: string) => card.getByText(name, { exact: true }).first()

  await expect(valence).toHaveAttribute('aria-valuetext', 'Neutral')

  await expect(async () => {
    await valence.fill('0')
    await valence.fill('-1')
    await expect(valence).toHaveAttribute('aria-valuetext', 'Sad', { timeout: 1000 })
  }).toPass()

  await expect(word('Sad')).toHaveCSS('color', 'rgb(198, 40, 40)')

  await valence.fill('1')
  await expect(word('Joyful')).toHaveCSS('color', 'rgb(21, 122, 60)')

  await expect(card).not.toContainText(/\d[.,]\d|→|—/)
})

test('a starting point moves the three bars', async ({ page }) => {
  await answerForRooms(page)
  await page.goto('/create')

  const tile = page.getByRole('button', { name: 'Lunch rush' })

  await tile.click()
  await expect(tile).toHaveAttribute('aria-pressed', 'true')
  await openOptions(page)

  await expect(page.getByRole('slider', { name: 'Valence' })).toHaveAttribute(
    'aria-valuetext',
    'Joyful',
  )

  await expect(page.getByRole('slider', { name: 'Energy' })).toHaveAttribute(
    'aria-valuetext',
    'Energetic',
  )

  await expect(page.getByRole('slider', { name: 'Texture' })).toHaveAttribute(
    'aria-valuetext',
    'Mixed',
  )
})

for (const { tile, place } of [
  { tile: 'Late-night bar', place: 'Late-night bar' },
  { tile: 'Lunch rush', place: null },
]) {
  test(`a plan from "${tile}" is for the right place`, async ({ page }) => {
    await answerForRooms(page)

    await page.route('**/api/plans', (route) => route.abort())
    await page.goto('/create')
    await page.getByRole('button', { name: tile }).click()

    const plan = page.waitForRequest('**/api/plans')

    await page.getByRole('button', { name: 'Plan 5 songs' }).click()

    expect((await plan).postDataJSON()).toMatchObject({ place, mood_name: null, summary: null })
  })
}

test('the place of a starting point goes away with its mood', async ({ page }) => {
  await answerForRooms(page)

  await page.route('**/api/plans', (route) => route.abort())
  await page.goto('/create')
  await page.getByRole('button', { name: 'Late-night bar' }).click()
  await openOptions(page)
  await page.getByRole('slider', { name: 'Energy' }).fill('-1')
  await page.keyboard.press('Escape')

  const plan = page.waitForRequest('**/api/plans')

  await page.getByRole('button', { name: 'Plan 5 songs' }).click()

  expect((await plan).postDataJSON()).toMatchObject({ energy: -1, place: null })
})
