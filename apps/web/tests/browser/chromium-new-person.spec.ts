import { expect, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'

import { openPanel } from './navigation'
import { answerTheQuestions, deleteAccount, invite, openPageAs, signUp } from './new-account'
import {
  addToNewPlaylist,
  expectMovingTime,
  makeSong,
  openPlaylistToEveryone,
  openSongToEveryone,
  planSongs,
  readTheRoom,
} from './new-song'
import { test } from './returning'

function makePerson() {
  const key = randomUUID().slice(0, 8)

  return { email: `${key}@example.com`, name: `Yeni Kafe ${key}`, username: `yeni_${key}` }
}

async function findSong(page: Page, title: string, maker: string) {
  await page.goto('/home')

  const search = await openPanel(page, 'Ara')

  await search.getByRole('searchbox', { name: 'Ne dinlemek istersiniz?' }).fill(title)
  await search.getByRole('link', { name: `${title} ${maker}`, exact: true }).click()

  await expect(search).toBeHidden()
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()

  return new URL(page.url()).pathname
}

test('a new person makes a song, shares it and leaves', async ({ browser, page }) => {
  test.setTimeout(180_000)

  const person = makePerson()
  const playlist = `Akşam ${person.username}`
  const admin = await openPageAs(browser, 'ada')
  const kule = await openPageAs(browser, 'kule')
  const guest = await openPageAs(browser, 'guest')

  const invitation = await test.step('an admin makes an invitation and copies the link', () =>
    invite(admin, person.email))

  await test.step('the new person signs up', () => signUp(page, invitation, person))
  await test.step('answers the first questions', () => answerTheQuestions(page, person))
  await test.step('agrees and sees the mood of a photo', () => readTheRoom(page))

  const title = await test.step('plans five songs', () =>
    planSongs(page, 'Bu mood için 5 şarkı planla'))

  await test.step('changes a text and makes one song', async () => {
    await page.getByLabel(`“${title}” nasıl olsun?`).fill('Yumuşak bir piyano ve yavaş bir bas.')
    await makeSong(page, title)
  })

  await test.step('plays the song', async () => {
    await page.getByRole('button', { name: `Çal: ${title}` }).click()
    await expectMovingTime(page)
  })

  await test.step('likes the song', async () => {
    const main = page.getByRole('main')

    await main.getByRole('button', { name: `Beğen: ${title}` }).click()
    await expect(main.getByRole('button', { name: `Beğeniyi kaldır: ${title}` })).toBeVisible()
  })

  await test.step('adds it to a new playlist', () => addToNewPlaylist(page, title, playlist))
  await test.step('opens the song to everyone', () => openSongToEveryone(page, title))

  const playlistAddress = await test.step('opens the playlist to everyone', () =>
    openPlaylistToEveryone(page, playlist))

  const songAddress = await test.step('another person finds the song', () =>
    findSong(kule, title, person.name))

  await test.step('sees similar songs and follows the maker', async () => {
    const similar = kule.locator('section').filter({
      has: kule.getByRole('heading', { name: 'Buna benzeyenler' }),
    })

    await expect(similar.getByRole('button', { name: /^Çal: / }).first()).toBeVisible()

    await kule.getByRole('main').getByRole('link', { name: person.name }).first().click()

    const saved = kule.waitForResponse('**/follow')

    await kule.getByRole('button', { name: `Takip et: ${person.name}` }).click()

    expect((await saved).status()).toBe(204)

    await expect(kule.getByRole('button', { name: `Takip ediliyor: ${person.name}` })).toBeVisible()
  })

  await test.step('the new person sees the news', async () => {
    await page.goto('/notifications')

    await expect(page.getByText('Kule Kahve sizi takip etmeye başladı.')).toBeVisible()
    await expect(page.getByText(`“${title}” hazır.`)).toBeVisible()
  })

  await test.step('clears the news for good', async () => {
    await page.getByRole('main').getByRole('button', { name: 'Temizle' }).click()
    await expect(page.getByText('Bildiriminiz yok')).toBeVisible()

    await page.reload()
    await expect(page.getByText('Bildiriminiz yok')).toBeVisible()
  })

  await test.step('a visitor plays the public playlist', async () => {
    await guest.goto(playlistAddress)
    await guest.getByRole('button', { name: 'Tümünü çal' }).click()
    await expectMovingTime(guest)
  })

  await test.step('the new person deletes the account and the song is gone', async () => {
    await deleteAccount(page)
    await kule.goto(songAddress)

    await expect(kule.getByRole('heading', { name: 'Böyle bir sayfa yok' })).toBeVisible()
  })
})
