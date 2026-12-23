import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('the page fits the screen and is accessible', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 })

  const hiddenWidth = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )

  expect(hiddenWidth).toBeLessThanOrEqual(0)

  const report = await new AxeBuilder({ page }).analyze()

  expect(report.violations).toEqual([])
})

test('the page follows the chosen language', async ({ context, page }) => {
  await page.goto('/')

  await expect(page.locator('html')).toHaveAttribute('lang', 'tr')

  await context.addCookies([{ name: 'language', value: 'en', url: page.url() }])

  await page.reload()

  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})

test('the API answers on the address of the web app', async ({ request }) => {
  const response = await request.get('/api/health')

  expect(await response.json()).toEqual({ status: 'ok' })
})
