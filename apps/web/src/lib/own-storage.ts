import { openStorage } from './device-storage'

export type Owner = string | null

const link = ' of '

function writeOwnName(name: string, owner: Owner): string {
  return `${name}${link}${owner ?? 'a visitor'}`
}

export function readOwn(name: string, owner: Owner): string | null {
  return openStorage((storage) => storage.getItem(writeOwnName(name, owner)))
}

export function saveOwn(name: string, owner: Owner, text: string) {
  openStorage((storage) => storage.setItem(writeOwnName(name, owner), text))
}

export function forgetOwn(name: string, owner: Owner) {
  openStorage((storage) => storage.removeItem(writeOwnName(name, owner)))
}

function removeNames(isOld: (name: string) => boolean) {
  openStorage((storage) => {
    const names = Array.from({ length: storage.length }, (_, place) => storage.key(place))

    names
      .filter((name) => name !== null)
      .filter(isOld)
      .forEach((name) => storage.removeItem(name))
  })
}

export function forgetOtherPeople(owner: Owner) {
  removeNames((name) => name.includes(link) && !name.endsWith(writeOwnName('', owner)))
}

export function forgetEveryone() {
  removeNames((name) => name.includes(link))
}
