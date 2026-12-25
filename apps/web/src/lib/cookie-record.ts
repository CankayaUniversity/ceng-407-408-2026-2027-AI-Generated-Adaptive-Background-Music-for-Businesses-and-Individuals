export const cookieCategories = ['player', 'searches', 'plans'] as const

export type CookieCategory = (typeof cookieCategories)[number]

export type CookieChoices = Record<CookieCategory, boolean>

type ChoiceRecord = {
  value: string
  choices: CookieChoices
  expires: number
}

const name = 'preferences'
const version = '1'
const lifetime = 180 * 24 * 60 * 60

export function chooseAll(isAllowed: boolean): CookieChoices {
  return { player: isAllowed, searches: isAllowed, plans: isAllowed }
}

export function writeChoiceCookie(choices: CookieChoices) {
  const flags = cookieCategories.map((category) => Number(choices[category])).join('')

  return { name, value: `${version}.${Date.now()}.${flags}` }
}

function parseChoice(value: string): ChoiceRecord | null {
  const [edition, time, flags, extra] = value.split('.')

  if (
    edition !== version ||
    !time ||
    !/^\d{13}$/.test(time) ||
    !flags ||
    !/^[01]{3}$/.test(flags) ||
    extra !== undefined
  ) {
    return null
  }

  const now = Date.now()
  const expires = Number(time) + lifetime * 1000

  if (Number(time) > now || now >= expires) {
    return null
  }

  const choices = chooseAll(false)

  cookieCategories.forEach((category, index) => {
    choices[category] = flags[index] === '1'
  })

  return { value, choices, expires }
}

function withCookies<Result>(work: () => Result): Result | null {
  if (typeof document === 'undefined') {
    return null
  }

  try {
    return work()
  } catch (error) {
    if (error instanceof DOMException && error.name === 'SecurityError') {
      return null
    }

    throw error
  }
}

export function readChoiceCookie(): ChoiceRecord | null {
  return withCookies(() => {
    const prefix = name + '='
    const cookies = document.cookie.split(/;\s*/).filter((pair) => pair.startsWith(prefix))
    const pair = cookies[0]

    return pair && cookies.length === 1 ? parseChoice(pair.slice(prefix.length)) : null
  })
}

export function storeChoices(choices: CookieChoices): boolean {
  const { value } = writeChoiceCookie(choices)

  return (
    withCookies(() => {
      const secure = window.location.protocol === 'https:' ? '; Secure' : ''

      document.cookie = `${name}=${value}; Path=/; Max-Age=${lifetime}; SameSite=Lax${secure}`

      return readChoiceCookie()?.value === value
    }) ?? false
  )
}
