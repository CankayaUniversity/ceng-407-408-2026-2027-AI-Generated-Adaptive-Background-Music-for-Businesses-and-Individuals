export type TimeLeft = { unit: 'minutes' | 'seconds'; count: number } | { unit: 'soon' }

const secondsOfMinute = 60
const step = 10

export function findTimeLeft(seconds: number): TimeLeft {
  if (seconds <= step / 2) {
    return { unit: 'soon' }
  }

  const rounded = Math.ceil(seconds / step) * step

  return rounded < secondsOfMinute
    ? { unit: 'seconds', count: rounded }
    : { unit: 'minutes', count: Math.round(rounded / secondsOfMinute) }
}
