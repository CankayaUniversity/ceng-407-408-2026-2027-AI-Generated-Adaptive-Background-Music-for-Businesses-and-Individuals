import {
  cookieCategories,
  readChoiceCookie,
  type CookieCategory,
  type CookieChoices,
} from './cookie-record'
import { openStorage } from './device-storage'

export type Owner = string | null

const storageNames: Record<CookieCategory, string> = {
  player: 'player',
  searches: 'recent searches',
  plans: 'plan changes',
}

const link = ' of '

function writeOwnName(category: CookieCategory, owner: Owner): string {
  return `${storageNames[category]}${link}${owner ?? 'a visitor'}`
}

export function readOwn(category: CookieCategory, owner: Owner): string | null {
  if (!readChoiceCookie()?.choices[category]) {
    return null
  }

  return openStorage((storage) => storage.getItem(writeOwnName(category, owner)))
}

export function saveOwn(category: CookieCategory, owner: Owner, text: string): boolean {
  if (!readChoiceCookie()?.choices[category]) {
    return false
  }

  return openStorage((storage) => storage.setItem(writeOwnName(category, owner), text)) !== null
}

export function forgetOwn(category: CookieCategory, owner: Owner) {
  openStorage((storage) => storage.removeItem(writeOwnName(category, owner)))
}

function removeNames(isOld: (category: CookieCategory, name: string) => boolean) {
  openStorage((storage) => {
    const names = Array.from({ length: storage.length }, (_, place) => storage.key(place))

    for (const name of names) {
      const category = cookieCategories.find((key) => name?.startsWith(storageNames[key] + link))

      if (name && category && isOld(category, name)) {
        storage.removeItem(name)
      }
    }
  })
}

export function forgetDisabled(choices: CookieChoices | null) {
  removeNames((category) => !choices?.[category])
}

export function forgetOtherPeople(owner: Owner) {
  removeNames((category, name) => name !== writeOwnName(category, owner))
}

export function forgetEveryone() {
  removeNames(() => true)
}
