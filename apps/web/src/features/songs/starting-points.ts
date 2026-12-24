import { BoltIcon, EyeIcon, FireIcon, MoonIcon, SunIcon } from '@heroicons/react/24/outline'
import type { ComponentType, SVGProps } from 'react'

import type { Mood } from '@/lib/mood'

type StartingPoint = {
  name: 'eveningLounge' | 'focus' | 'lateNightBar' | 'lunchRush' | 'morningCoffee'
  mood: Mood
  Icon: ComponentType<SVGProps<SVGSVGElement>>
}

export const startingPoints: StartingPoint[] = [
  { name: 'morningCoffee', Icon: SunIcon, mood: { valence: 0.5, energy: -0.3, texture: -0.6 } },
  { name: 'lunchRush', Icon: BoltIcon, mood: { valence: 0.6, energy: 0.6, texture: 0.1 } },
  { name: 'eveningLounge', Icon: FireIcon, mood: { valence: 0.4, energy: -0.1, texture: -0.3 } },
  { name: 'lateNightBar', Icon: MoonIcon, mood: { valence: 0.2, energy: 0.5, texture: 0.7 } },
  { name: 'focus', Icon: EyeIcon, mood: { valence: 0.1, energy: -0.6, texture: 0.2 } },
]
