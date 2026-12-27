import { expect, type Locator, type Page } from '@playwright/test'

import { photo } from './photo'
import { openSong } from './plans'

const timeToMake = { timeout: 60_000 }

const window = (page: Page, name: string) => page.getByRole('dialog', { name })

export async function readTheRoom(page: Page) {
  await page.getByRole('button', { name: 'Kabul ediyorum' }).click()
  await page.getByLabel(/Fotoğrafı buraya bırakın/).setInputFiles(photo)

  await expect(page.getByAltText('Seçtiğiniz fotoğraf')).toBeVisible()

  await page.getByRole('button', { name: 'Ortamı analiz et' }).click()

  await expect(page.getByRole('heading', { name: 'Sıcak huzur', exact: true })).toBeVisible()
  await expect(page.getByText('Devam edince fotoğraf silinir.')).toBeVisible()
}

export async function planSongs(page: Page, action: string) {
  await page.getByRole('button', { name: action }).click()

  const titles = page.getByRole('list', { name: 'Şarkı planınız' }).getByRole('heading')

  await expect(titles).toHaveCount(5, timeToMake)

  const title = await titles.first().innerText()

  await openSong(page, title)

  return title
}

export async function makeSong(page: Page, title: string, clickCount = 1) {
  await page.getByRole('button', { name: `Bu şarkıyı yap: ${title}` }).click({ clickCount })

  const pause = page.getByRole('button', { name: `Duraklat: ${title}` })

  await expect(pause).toBeVisible(timeToMake)
  await pause.click()
}

export async function expectMovingTime(page: Page) {
  const player = page.getByRole('region', { name: 'Müzik çalar' })

  await expect(player.getByRole('button', { name: 'Duraklat', exact: true })).toBeVisible()
  await player.getByRole('button', { name: /^Tam ekran: / }).press('Enter')

  const fullPlayer = window(page, 'Tam ekran')
  const position = fullPlayer.getByRole('slider', { name: 'Şarkının yeri' })

  await expect(position).toHaveAttribute('aria-valuetext', /^0:0[2-9]/)

  await page.keyboard.press('Escape')
  await expect(fullPlayer).toBeHidden()
}

export async function chooseInMenu(area: Locator, title: string, name: string) {
  const page = area.page()
  const entryOfMenu = page.getByRole('menuitem', { name })

  const entryOfDrawer = page
    .getByRole('dialog')
    .getByRole('button', { name })
    .or(page.getByRole('dialog').getByRole('link', { name }))

  await area.getByRole('button', { name: `Seçenekler: ${title}` }).click()
  await entryOfMenu.or(entryOfDrawer).click()
}

export async function addToNewPlaylist(page: Page, title: string, playlist: string) {
  await chooseInMenu(page.getByRole('main'), title, 'Listeye ekle')
  await page.getByRole('textbox', { name: 'Yeni liste' }).fill(playlist)
  await page.getByRole('button', { name: 'Oluştur ve ekle' }).click()

  await expect(page.getByText(`“${playlist}” listesine eklendi.`)).toBeVisible()
}

export async function openSongToEveryone(page: Page, title: string) {
  await chooseInMenu(page.getByRole('main'), title, 'Herkese aç')

  await expect(page.getByText(`“${title}” artık herkese açık.`)).toBeVisible()
}

export async function openPlaylistToEveryone(page: Page, playlist: string) {
  await page.goto('/library')
  await page.getByRole('main').getByRole('link', { name: playlist }).click()

  await expect(page.getByRole('heading', { level: 1, name: playlist })).toBeVisible()

  await page.getByRole('button', { name: 'Paylaş', exact: true }).click()

  const share = page.getByRole('dialog', { name: `“${playlist}” için paylaşım` })

  await share.getByRole('radio', { name: 'Herkes' }).check()
  await share.getByRole('button', { name: 'Devam et' }).click()

  await expect(share.getByRole('button', { name: 'Bağlantıyı kopyala' })).toBeVisible()

  return new URL(page.url()).pathname
}
