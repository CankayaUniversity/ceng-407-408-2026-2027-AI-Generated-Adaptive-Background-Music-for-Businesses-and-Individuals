import { expect, test } from '@playwright/test'

import { visitors } from './visitors'

const pages = visitors
  .filter(({ name }) => name === 'a guest')
  .flatMap((guest) => guest.pages)
  .filter((address) => /^\/[a-z-]*$/.test(address) && address !== '/not-a-page')

test('each public page has its own title and description', async ({ page }) => {
  const titles: string[] = []
  const descriptions: (string | null)[] = []

  for (const address of pages) {
    await page.goto(address)

    titles.push(await page.title())

    descriptions.push(
      await page.locator('meta[name="description"]').first().getAttribute('content'),
    )
  }

  expect(new Set(titles).size).toBe(pages.length)
  expect(new Set(descriptions).size).toBe(pages.length)
})

test('search engines find the list of pages and no closed area', async ({ request }) => {
  const rules = await (await request.get('/robots.txt')).text()
  const [, list = ''] = /^Sitemap: (.+)$/m.exec(rules) ?? []
  const pageList = await (await request.get(list)).text()

  expect(pageList).toContain('/help</loc>')
  expect(rules + pageList).not.toContain('admin')
})

test('a closed page is not for search engines', async ({ page }) => {
  await page.goto('/reset-password')

  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex')
})

test('each icon of the home screen and the share picture open', async ({ page, request }) => {
  await page.goto('/')

  const manifest = await (await request.get('/manifest.webmanifest')).text()
  const icon = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href')
  const picture = await page.locator('meta[property="og:image"]').getAttribute('content')
  const icons = [...manifest.matchAll(/"src":"([^"]+)"/g)].map(([, address]) => address)

  expect(icons).toHaveLength(4)

  for (const address of [icon, picture, ...icons]) {
    const answer = await request.get(address ?? '')

    expect(answer.status(), address ?? '').toBe(200)
    expect(answer.headers()['content-type']).toMatch(/^image\//)
  }
})

test('the start page describes the site in a script with the nonce', async ({ page }) => {
  await page.goto('/')

  const script = page.locator('script[type="application/ld+json"]')

  expect(JSON.parse(await script.innerText())).toMatchObject({ '@type': 'WebSite' })
  expect(await script.evaluate((element: HTMLScriptElement) => element.nonce)).not.toBe('')
})
