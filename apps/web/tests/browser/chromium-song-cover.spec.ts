import { expect } from '@playwright/test'

import { test } from './english'
import { stateOf } from './people'

test.use({ storageState: stateOf('kule') })

test('a song opens with one complete header and a stationary cover destination', async ({
  page,
}) => {
  await page.goto('/home')

  const tile = page.locator('main article h3 a[href^="/song/"]').first()

  await expect(tile).toBeVisible()

  const title = await tile.innerText()
  const header = page.locator('main header').first()

  await page.evaluate(() => {
    const headers = new Set<Element>()

    const observer = new MutationObserver(() => {
      const title = document.querySelector('main header h1')

      if (title && location.pathname.startsWith('/song/')) {
        headers.add(title)
        document.documentElement.dataset.headings = String(headers.size)
      }
    })

    observer.observe(document.body, { childList: true, subtree: true })
  })

  await tile.click()
  await expect(header.getByRole('heading', { level: 1 })).toHaveText(title)
  await expect(header.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-headings', '1')

  await expect(header).toHaveCSS('animation-name', 'none')
})
