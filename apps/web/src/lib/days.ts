export const placeOfUsers = 'Europe/Istanbul'

const millisecondsOfDay = 86_400_000

export function findDay(moment: Date | string): string {
  return new Date(moment).toLocaleDateString('en-CA', { timeZone: placeOfUsers })
}

export function findNoon(day: string): Date {
  return new Date(`${day}T12:00:00+03:00`)
}

export function findDayBefore(day: string): string {
  return findDay(new Date(findNoon(day).getTime() - millisecondsOfDay))
}
