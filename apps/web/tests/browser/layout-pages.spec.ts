import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

import { findHiddenWidth } from './hidden-width'
import { accessSizes, layoutSizes } from './sizes'
import { visitors } from './visitors'

declare global {
  interface Window {
    policyViolations: string[]
  }
}

const colorSchemes = ['light', 'dark'] as const

async function expectPolicy(page: Page) {
  expect(await page.evaluate(() => window.policyViolations)).toEqual([])
}

async function forgetStylesOfAxe(page: Page) {
  await page.evaluate(() => {
    window.policyViolations = []
  })
}

async function expectAccess(page: Page) {
  for (const colorScheme of colorSchemes) {
    await page.emulateMedia({ colorScheme })

    await expect(async () => {
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    }).toPass({ timeout: 30_000 })
  }

  await forgetStylesOfAxe(page)
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.policyViolations = []

    document.addEventListener('securitypolicyviolation', (violation) => {
      window.policyViolations.push(`${violation.effectiveDirective} ${violation.blockedURI}`)
    })
  })
})

for (const { name, storageState, pages } of visitors) {
  test.describe(name, () => {
    test.use({ storageState })

    for (const address of pages) {
      test(`${address} fits each size, is accessible and keeps its policy`, async ({
        browserName,
        page,
      }) => {
        const response = await page.goto(address)

        expect(response?.headers()['content-security-policy']).toContain("'strict-dynamic'")

        for (const size of layoutSizes[browserName]) {
          await test.step(`${size.width}x${size.height}`, async () => {
            await page.setViewportSize(size)

            await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

            expect(await findHiddenWidth(page)).toBeLessThanOrEqual(0)

            await expectPolicy(page)

            if (accessSizes[browserName].includes(size)) {
              await expectAccess(page)
            }
          })
        }
      })
    }
  })
}
