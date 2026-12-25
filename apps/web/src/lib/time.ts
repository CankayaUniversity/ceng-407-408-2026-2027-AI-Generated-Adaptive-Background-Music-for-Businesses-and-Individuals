export function writeTime(seconds: number): string {
  const whole = Math.floor(seconds)

  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

export function writeDuration(seconds: number): string {
  const whole = Math.floor(seconds)

  return `PT${Math.floor(whole / 60)}M${whole % 60}S`
}

export function splitLength(seconds: number): { hours: number; minutes: number } {
  const minutes = Math.max(1, Math.round(seconds / 60))

  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 }
}
