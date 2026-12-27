import { expect, type Page } from '@playwright/test'

import { expectAccessWhenStill } from './access'
import { answerForSongs, test } from './listener'
import { songs } from './visitors'

function findPlayer(page: Page) {
  return page.getByRole('region', { name: 'Player' })
}

function findFullPlayer(page: Page) {
  return page.getByRole('dialog', { name: 'Full screen' })
}

async function openFullScreen(page: Page) {
  await findPlayer(page)
    .getByRole('button', { name: /^Full screen: / })
    .press('Enter')
}

test('a song plays and stays on the next page', async ({ page }) => {
  await page.goto('/profile/kule')

  const player = findPlayer(page)

  await player.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(player.getByRole('button', { name: 'Pause' })).toBeVisible()

  const title = 'Pencere Kenarı'
  const song = page.getByRole('main').getByRole('link', { name: title, exact: true })

  await expect(song).toHaveAttribute('href', songs.public)
  await song.click()

  await expect(page).toHaveURL(songs.public)
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  await expect(player.getByRole('button', { name: 'Pause' })).toBeVisible()
  await expect(player.getByText('First light')).toBeVisible()
})

test('the next song stays after a reload', async ({ page }) => {
  const player = findPlayer(page)

  await player.getByRole('button', { name: 'Next' }).click()
  await expect(player.getByText('Lunch hour')).toBeVisible()

  await page.reload()

  await expect(player.getByText('Lunch hour')).toBeVisible()
  await expect(player.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
})

test('the next song starts at the end of a song', async ({ page }) => {
  const player = findPlayer(page)

  await player.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(player.getByRole('button', { name: 'Pause' })).toBeVisible()

  await openFullScreen(page)

  const position = findFullPlayer(page).getByRole('slider', { name: 'Song position' })

  await position.fill('37')
  await expect(position).toHaveAttribute('aria-valuetext', /^0:3[7-9]/)
  await expect(position).toHaveAttribute('aria-valuetext', /^0:0[2-9]/, { timeout: 10_000 })

  await page.keyboard.press('Escape')
  await expect(player.getByText('Lunch hour')).toBeVisible()
})

test('only one tab plays', async ({ context, page }) => {
  const second = await context.newPage()

  await answerForSongs(second)
  await second.goto('/help')

  await findPlayer(page).getByRole('button', { name: 'Play', exact: true }).click()
  await expect(findPlayer(page).getByRole('button', { name: 'Pause' })).toBeVisible()

  await second.bringToFront()
  await findPlayer(second).getByRole('button', { name: 'Play', exact: true }).click()

  await expect(findPlayer(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible()
})

test('the keyboard controls the player and opens the full screen', async ({ page }) => {
  const player = findPlayer(page)

  await expect(player).toBeVisible()
  await page.keyboard.press('Shift+ArrowRight')
  await expect(player.getByText('Lunch hour')).toBeVisible()

  await expect(player.getByRole('button', { name: 'Pause' })).toBeVisible()

  await page.keyboard.press('Space')
  await expect(player.getByRole('button', { name: 'Play', exact: true })).toBeVisible()

  await openFullScreen(page)
  await expect(findFullPlayer(page)).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(findFullPlayer(page)).toBeHidden()
})

test('the help window closes and leaves the full screen open', async ({ page }) => {
  await openFullScreen(page)
  await findFullPlayer(page).getByRole('button', { name: 'Keyboard controls' }).click()

  const help = page.getByRole('dialog', { name: 'Keyboard controls' })

  await expect(help.getByText('Shift').first()).toBeVisible()
  await page.keyboard.press('Escape')

  await expect(help).toBeHidden()
  await expect(findFullPlayer(page)).toBeVisible()
})

test('the player says when no song can be opened', async ({ page }) => {
  await page.route('**/api/songs/*/audio', (route) => route.fulfill({ status: 404 }))
  await findPlayer(page).getByRole('button', { name: 'Play', exact: true }).click()

  await expect(findPlayer(page).getByRole('status')).not.toBeEmpty()
  await expect(findPlayer(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible()
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`the bar and the full screen are accessible in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await expect(findPlayer(page)).toBeVisible()
    await expect(findPlayer(page)).toHaveCSS('opacity', '1')

    await expectAccessWhenStill(page)

    await openFullScreen(page)
    await expect(findFullPlayer(page)).toHaveCSS('opacity', '1')

    await expectAccessWhenStill(page)
  })
}
