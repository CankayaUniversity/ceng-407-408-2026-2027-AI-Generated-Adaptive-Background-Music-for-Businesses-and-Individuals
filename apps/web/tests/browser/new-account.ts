import { expect, type Browser, type Page } from '@playwright/test'

import { guest, password, stateOf } from './people'
import { rememberChoices } from './returning'
import { adminArea } from './visitors'

export type NewPerson = { email: string; name: string; username: string }

export async function openPageAs(browser: Browser, person: 'ada' | 'guest' | 'kule') {
  const context = await browser.newContext({
    storageState: person === 'guest' ? guest : stateOf(person),
  })

  await rememberChoices(context)

  return context.newPage()
}

export async function invite(admin: Page, email: string) {
  await admin.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await admin.goto(`${adminArea}/people`)
  await admin.getByText('Davetler', { exact: true }).click()
  await admin.getByRole('textbox', { name: 'E-posta adresi' }).fill(email)
  await admin.getByRole('button', { name: 'Davet et', exact: true }).click()

  await admin
    .getByRole('dialog', { name: 'Davet hazır' })
    .getByRole('button', { name: 'Bağlantıyı kopyala' })
    .click()

  await expect(admin.getByText('Bağlantı kopyalandı.')).toBeVisible()

  const { pathname, hash } = new URL(await admin.evaluate(() => navigator.clipboard.readText()))

  return pathname + hash
}

export async function signUp(page: Page, invitation: string, { email, name }: NewPerson) {
  await page.goto(invitation)

  await expect(page.getByLabel('E-posta adresi')).toHaveValue(email)

  await page.getByLabel('Adınız veya mekânınızın adı').fill(name)
  await page.getByLabel('Şifre', { exact: true }).fill(password)
  await page.getByRole('checkbox', { name: /18 yaşında/ }).check()
  await page.getByRole('checkbox', { name: /kabul ediyorum/ }).check()
  await page.getByRole('button', { name: 'Hesap aç' }).click()

  await expect(page).toHaveURL('/onboarding')
}

export async function answerTheQuestions(page: Page, { name, username }: NewPerson) {
  const next = page.getByRole('button', { name: 'Devam' })

  await page.getByRole('textbox', { name: 'Kullanıcı adı' }).fill(username)
  await next.click()
  await page.getByRole('radio', { name: 'Kafe', exact: true }).check()
  await next.click()
  await page.getByRole('checkbox', { name: 'Caz', exact: true }).check()
  await page.getByRole('button', { name: 'Bitir' }).click()

  await expect(page.getByRole('heading', { name: `Hazırsınız, ${name}` })).toBeVisible()
  await expect(page).toHaveURL('/mood')
}

export async function deleteAccount(page: Page) {
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Hesabı sil' }).click()

  const window = page.getByRole('dialog', { name: 'Hesabınız silinsin mi?' })

  await window.getByLabel('Onaylamak için şifrenizi yazın').fill(password)
  await window.getByRole('button', { name: 'Hesabı sil' }).click()

  await expect(page).toHaveURL('/')
}
