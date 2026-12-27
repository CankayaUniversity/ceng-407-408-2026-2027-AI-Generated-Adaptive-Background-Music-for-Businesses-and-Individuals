import { expect, type Page } from '@playwright/test'

import { test } from './english'
import { stateOf } from './people'
import { openMoodPage } from './rooms'

test.use({ storageState: stateOf('ece') })

const statusWith = (page: Page, words: string) =>
  page.getByRole('main').getByRole('status').filter({ hasText: words })

test.beforeEach(async ({ page }) => {
  await openMoodPage(page)
  await page.getByRole('radio', { name: 'Camera' }).check()
})

test('the user takes a photo, takes it again and stops the camera', async ({ page }) => {
  await page.getByRole('button', { name: 'Start camera' }).click()

  await expect(page.getByLabel('Live picture of the camera')).toBeVisible()

  await page.getByRole('button', { name: 'Take photo' }).click()

  await expect(page.getByAltText('The photo that you chose')).toBeVisible()

  await page.getByRole('button', { name: 'Take again' }).click()

  await expect(page.getByText('We need to see the room')).toBeVisible()
})

test('the user changes to the other camera', async ({ page }) => {
  await page.evaluate(() => {
    const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)

    navigator.mediaDevices.getUserMedia = (wishes) => {
      document.body.dataset.wishes = JSON.stringify(wishes)

      return open(wishes)
    }

    navigator.mediaDevices.enumerateDevices = async () => {
      const camera = { kind: 'videoinput' as const, deviceId: '', groupId: '', label: '' }
      const device = { ...camera, toJSON: () => camera }

      return [device, device]
    }

    MediaStreamTrack.prototype.getSettings = () => ({ facingMode: 'environment' })
  })

  await page.getByRole('button', { name: 'Start camera' }).click()
  await page.getByRole('button', { name: 'Switch camera' }).click()

  await expect(page.getByLabel('Live picture of the camera')).toBeVisible()
  await expect(page.locator('body')).toHaveAttribute('data-wishes', /"facingMode":"user"/)
})

for (const [error, help] of [
  ['NotAllowedError', 'The browser blocks the camera.'],
  ['NotFoundError', 'There is no camera on this device.'],
  ['NotReadableError', 'The camera does not start.'],
] as const) {
  test(`the page helps after ${error}`, async ({ page }) => {
    await page.evaluate((name) => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('', name))
    }, error)

    await page.getByRole('button', { name: 'Start camera' }).click()

    await expect(statusWith(page, help)).toBeVisible()
  })
}

test('an unknown error shows help and stays visible for the team', async ({ page }) => {
  const reported = page.waitForEvent('pageerror')

  await page.evaluate(() => Object.defineProperty(navigator, 'mediaDevices', { value: undefined }))
  await page.getByRole('button', { name: 'Start camera' }).click()

  await expect(statusWith(page, 'does not start')).toBeVisible()

  expect((await reported).name).toBe('TypeError')
})

test('the page says when the camera disappears', async ({ page }) => {
  await page.getByRole('button', { name: 'Start camera' }).click()

  await page.getByLabel('Live picture of the camera').evaluate((video: HTMLVideoElement) => {
    if (video.srcObject instanceof MediaStream) {
      video.srcObject.getTracks().forEach((track) => track.dispatchEvent(new Event('ended')))
    }
  })

  await expect(statusWith(page, 'The camera stopped.')).toBeVisible()
})

test('the page says when the browser cannot make the photo', async ({ page }) => {
  await page.evaluate(() => {
    OffscreenCanvas.prototype.convertToBlob = () => Promise.reject(new Error('No photo'))
  })

  await page.getByRole('button', { name: 'Start camera' }).click()
  await page.getByRole('button', { name: 'Take photo' }).click()

  await expect(statusWith(page, 'does not start')).toBeVisible()
})

test('the camera stops when the user leaves before it starts', async ({ page }) => {
  const isStopped = page.evaluate(
    () =>
      new Promise<boolean>((resolve) => {
        const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)

        navigator.mediaDevices.getUserMedia = async (wishes) => {
          const stream = await open(wishes)

          await new Promise((next) => setTimeout(next, 500))

          setTimeout(() =>
            resolve(stream.getTracks().every((track) => track.readyState === 'ended')),
          )

          return stream
        }
      }),
  )

  await page.getByRole('button', { name: 'Start camera' }).click()
  await page.getByRole('radio', { name: 'Describe' }).check()

  expect(await isStopped).toBe(true)
})
