import { useEffect, useState } from 'react'

export const sleepChoices = ['off', 'song', '15', '30', '60'] as const

export type SleepChoice = (typeof sleepChoices)[number]

export function useSleepTimer(onSleep: () => void) {
  const [choice, setChoice] = useState<SleepChoice>('off')

  useEffect(() => {
    if (choice === 'off' || choice === 'song') {
      return
    }

    const timer = window.setTimeout(
      () => {
        setChoice('off')
        onSleep()
      },
      Number(choice) * 60_000,
    )

    return () => window.clearTimeout(timer)
  }, [choice, onSleep])

  return { sleep: choice, setSleep: setChoice }
}
