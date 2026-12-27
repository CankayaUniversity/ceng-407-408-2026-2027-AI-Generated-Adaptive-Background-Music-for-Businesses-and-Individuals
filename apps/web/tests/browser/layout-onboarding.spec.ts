import { expect, test } from '@playwright/test'

import { findHiddenWidth } from './hidden-width'
import { stateOf } from './people'
import { accessSizes, layoutSizes } from './sizes'

test.use({ storageState: stateOf('yeni_mekan'), reducedMotion: 'reduce' })

test('the questions fit and keep the answers when going back', async ({
  browserName,
  page,
}, info) => {
  const progress = page.getByRole('list', { name: 'Sorular' })
  const skip = page.getByRole('button', { name: 'Atla' })
  const back = page.getByRole('button', { name: 'Geri' })
  const username = page.getByRole('textbox', { name: 'Kullanıcı adı' })
  const cafe = page.getByRole('radio', { name: 'Kafe', exact: true })

  await page.goto('/onboarding')
  await expect(username).toBeVisible()
  await page.evaluate(() => document.fonts.ready)

  async function checkStep(label: string) {
    await expect(progress.locator('[aria-current="step"]')).toContainText(label)

    for (const size of layoutSizes[browserName]) {
      await page.setViewportSize(size)

      expect(await findHiddenWidth(page), label).toBeLessThanOrEqual(0)

      if (accessSizes[browserName].includes(size)) {
        await info.attach(`${label} ${size.width}`, {
          body: await page.screenshot({ animations: 'disabled' }),
          contentType: 'image/png',
        })
      }
    }
  }

  await checkStep('Adınız')
  await username.fill('a')

  await expect(page.getByRole('main').getByRole('alert')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Devam' })).toBeDisabled()

  await skip.click()
  await cafe.check()
  await checkStep('Mekânınız')

  await skip.click()
  await page.getByRole('checkbox', { name: 'Caz', exact: true }).check()
  await checkStep('Müziğiniz')

  await back.click()
  await expect(cafe).toBeChecked()

  await back.click()
  await expect(username).toHaveValue('a')
  await expect(page.getByRole('heading', { name: 'Kullanıcı adınızı seçin' })).toBeFocused()
})

test('a name that is typed before the scripts arrive is checked', async ({ page }) => {
  const scripts = Promise.withResolvers<void>()

  await page.route('**/*.js', async (route) => {
    await scripts.promise
    await route.fallback()
  })

  await page.goto('/onboarding', { waitUntil: 'commit' })
  await page.getByRole('textbox', { name: 'Kullanıcı adı' }).fill('a')
  scripts.resolve()

  await expect(page.getByRole('main').getByRole('alert')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Devam' })).toBeDisabled()
})
