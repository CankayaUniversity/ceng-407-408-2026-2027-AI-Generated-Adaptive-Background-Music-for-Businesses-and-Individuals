import type { Route } from 'next'

function isAddress(value: string): value is Route {
  return /^\/(?![/\\])[^\\\s]*$/.test(value)
}

function writeAddress(address: string): Route {
  if (!isAddress(address)) {
    throw new TypeError('An address starts with one slash')
  }

  return address
}

export const landingAddress = writeAddress('/')

export const homeAddress = writeAddress('/home')

export const createAddress = writeAddress('/create')

export const onboardingAddress = writeAddress('/onboarding')

export const loginAddress = writeAddress('/login')

export const signUpAddress = writeAddress('/sign-up')

export const ownSongsAddress = writeAddress('/library?view=mine')

export const sitemapAddress = writeAddress('/sitemap.xml')

export const helpAddress = writeAddress('/help')

export const termsAddress = writeAddress('/terms')

export const privacyAddress = writeAddress('/privacy')

export const forgotPasswordAddress = writeAddress('/forgot-password')

export const resetPasswordAddress = writeAddress('/reset-password')

export const settingsAddress = writeAddress('/settings')

export const editProfileAddress = writeAddress('/settings/profile')

export const adminAddress = writeAddress('/admin')

export const reportsAddress = writeAddress('/admin/reports')

export function writeLoginAddress(returnAddress: string): Route {
  return writeAddress(`${loginAddress}?${new URLSearchParams({ next: returnAddress })}`)
}

export function readReturnAddress(next: unknown): Route {
  return typeof next === 'string' && isAddress(next) ? next : homeAddress
}

export function writePlanAddress(id: string): Route {
  return writeAddress(`${createAddress}?${new URLSearchParams({ plan: id })}`)
}

export function writeSongAddress(id: string): Route {
  return writeAddress(`/song/${encodeURIComponent(id)}`)
}

export function writePlaylistAddress(id: string): Route {
  return writeAddress(`/playlist/${encodeURIComponent(id)}`)
}

export function writePersonAddress(username: string): Route {
  return writeAddress(`/profile/${encodeURIComponent(username)}`)
}

export function writeAccountsAddress(words: string): Route {
  return writeAddress(`/admin/people?${new URLSearchParams({ words })}`)
}
