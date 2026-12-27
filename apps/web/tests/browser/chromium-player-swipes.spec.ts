import { expect, type Page } from '@playwright/test'

import { test } from './listener'

test.use({ viewport: { width: 375, height: 812 }, hasTouch: true })

async function swipe(page: Page, x: number, y: number) {
  const player = page.getByRole('region', { name: 'Player' })
  const box = await player.boundingBox()
  const start = { x: (box?.x ?? 0) + 110, y: (box?.y ?? 0) + 30 }
  const client = await page.context().newCDPSession(page)
  const steps = 8

  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] })

  for (let step = 1; step <= steps; step += 1) {
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: start.x + (x * step) / steps, y: start.y + (y * step) / steps }],
    })

    await page.waitForTimeout(16)
  }

  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}

test('a swipe to the side changes the song', async ({ page }) => {
  const player = page.getByRole('region', { name: 'Player' })

  await expect(player).toBeVisible()
  await swipe(page, -100, 0)

  await expect(player.getByText('Lunch hour')).toBeVisible()
  await expect(page.getByRole('dialog')).toBeHidden()

  await swipe(page, 100, 0)
  await expect(player.getByText('First light')).toBeVisible()
})

test('a swipe changes the song before the last scripts of the page arrive', async ({ page }) => {
  const player = page.getByRole('region', { name: 'Player' })
  const source = await (await page.request.get('/help')).text()

  await page.route('**/*.js', async (route) => {
    if (source.includes(new URL(route.request().url()).pathname)) {
      await route.fallback()
    }
  })

  await page.reload({ waitUntil: 'commit' })
  await expect(player).toBeVisible()
  await swipe(page, -100, 0)

  await expect(player.getByText('Lunch hour')).toBeVisible()
})

test('a short swipe changes nothing', async ({ page }) => {
  const player = page.getByRole('region', { name: 'Player' })

  await expect(player).toBeVisible()
  await swipe(page, -20, 0)

  await page.waitForTimeout(500)
  await expect(player.getByText('First light')).toBeVisible()
})

test('a swipe up opens the full screen', async ({ page }) => {
  await expect(page.getByRole('region', { name: 'Player' })).toBeVisible()
  await swipe(page, 0, -350)

  await expect(page.getByRole('dialog', { name: 'Full screen' })).toBeVisible()
  await expect(page.getByRole('dialog').getByText('First light').first()).toBeVisible()
})
