import { expect } from '@playwright/test'

import { test } from './english'
import { stateOf } from './people'
import { adminArea } from './visitors'

test.use({ storageState: stateOf('ada') })

const textService = {
  changed_at: '2026-12-25T09:00:00Z',
  last_four: '1234',
  settings: {
    kind: 'text',
    service: 'openai_format',
    address: 'https://text.example.com/v1',
    model: 'text-1',
    extra_fields: {},
  },
}

const musicService = {
  changed_at: '2026-12-25T09:05:00Z',
  last_four: '1234',
  settings: { kind: 'music', service: 'elevenlabs', model: 'music-1', songs_at_once: 2 },
}

test('an admin chooses how many songs the app makes at the same time', async ({ page }) => {
  const savedServices: unknown[] = []

  await page.route('**/api/admin/providers', async (route) => {
    if (route.request().method() !== 'PUT') {
      return route.fallback()
    }

    savedServices.push(route.request().postDataJSON())

    return route.fulfill({ status: 204 })
  })

  await page.goto(`${adminArea}/services`)

  const music = page.locator('#music')
  const number = music.getByRole('spinbutton', { name: 'Songs at the same time' })
  const save = music.getByRole('button', { name: 'Save' })

  await expect(number).toHaveValue('2')

  for (const wrongNumber of ['', '0', '4']) {
    await number.fill(wrongNumber)
    await save.click()

    expect(await number.evaluate((input: HTMLInputElement) => input.validity.valid)).toBe(false)
  }

  await number.fill('3')
  await save.click()

  await expect(page.getByText('The service is saved. Test it now.')).toBeVisible()

  expect(savedServices).toEqual([
    { kind: 'music', service: 'elevenlabs', model: 'music-1', songs_at_once: 3, key: null },
  ])
})

test('the first music service leaves the words in the other forms alone', async ({ page }) => {
  const services: unknown[] = [textService]

  await page.route('**/api/admin/providers', async (route) => {
    if (route.request().method() === 'PUT') {
      services.unshift(musicService)

      return route.fulfill({ status: 204 })
    }

    return route.fulfill({ json: services })
  })

  await page.goto(`${adminArea}/services`)

  const music = page.locator('#music')
  const model = page.locator('#text').getByRole('textbox', { name: 'Name of the model' })

  await model.fill('typed-but-not-saved')
  await music.getByLabel('API key').fill('example-key-1234')
  await music.getByRole('textbox', { name: 'Name of the model' }).fill('music-1')
  await music.getByRole('spinbutton', { name: 'Songs at the same time' }).fill('2')
  await music.getByRole('button', { name: 'Save' }).click()

  await expect(music.getByText('Last change')).toBeVisible()
  await expect(model).toHaveValue('typed-but-not-saved')
})

test('an admin changes the service for texts to Claude and back', async ({ page }) => {
  const savedServices: unknown[] = []

  await page.route('**/api/admin/providers', async (route) => {
    if (route.request().method() === 'PUT') {
      savedServices.push(route.request().postDataJSON())

      return route.fulfill({ status: 204 })
    }

    return route.fulfill({ json: [textService] })
  })

  await page.goto(`${adminArea}/services`)

  const form = page.locator('#text')
  const address = form.getByRole('textbox', { name: 'Address of the service' })
  const model = form.getByRole('textbox', { name: 'Name of the model' })
  const key = form.getByLabel('API key')

  await expect(address).toHaveValue('https://text.example.com/v1')

  await form.getByText('Claude', { exact: true }).click()

  await expect(address).toBeHidden()
  await expect(model).toHaveValue('')

  await model.fill('claude-1')
  await form.getByRole('button', { name: 'Save' }).click()

  expect(await key.evaluate((input: HTMLInputElement) => input.validity.valid)).toBe(false)

  await form.getByText('OpenAI format', { exact: true }).click()

  await expect(address).toHaveValue('https://text.example.com/v1')
  await expect(model).toHaveValue('text-1')

  await form.getByText('Claude', { exact: true }).click()

  await expect(model).toHaveValue('claude-1')

  await key.fill('example-key-1234')
  await form.getByRole('button', { name: 'Save' }).click()

  await expect(page.getByText('The service is saved. Test it now.')).toBeVisible()

  expect(savedServices).toEqual([
    {
      kind: 'text',
      service: 'anthropic',
      model: 'claude-1',
      extra_fields: {},
      key: 'example-key-1234',
    },
  ])
})
