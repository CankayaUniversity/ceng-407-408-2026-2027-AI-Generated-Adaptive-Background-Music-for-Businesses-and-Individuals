import { expect, test } from '@playwright/test'

test.beforeEach(async ({ context, page, baseURL }) => {
  await context.addCookies([{ name: 'language', value: 'en', url: baseURL }])

  await page.goto('/mood')
  await page.getByRole('radio', { name: 'Camera' }).check()
})

test('the user takes a photo, takes it again and stops the camera', async ({ page }) => {
  await page.getByRole('button', { name: 'Start camera' }).click()

  await expect(page.getByLabel('Live picture of the camera')).toBeVisible()

  await page.getByRole('button', { name: 'Take photo' }).click()

  await expect(page.getByAltText('The photo that you chose')).toBeVisible()

  await page.getByRole('button', { name: 'Take again' }).click()

  await expect(page.getByText('The camera is off.')).toBeVisible()
})

for (const [error, help] of [
  ['NotAllowedError', 'The browser blocks the camera.'],
  ['NotReadableError', 'Another app uses the camera.'],
  ['NotFoundError', 'There is no camera on this device.'],
] as const) {
  test(`the page helps after ${error}`, async ({ page }) => {
    await page.evaluate((name) => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('', name))
    }, error)

    await page.getByRole('button', { name: 'Start camera' }).click()

    await expect(page.getByRole('main').getByRole('alert')).toContainText(help)
  })
}
