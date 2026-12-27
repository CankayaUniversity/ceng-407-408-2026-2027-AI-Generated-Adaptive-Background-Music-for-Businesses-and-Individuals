import { BoltIcon, EyeIcon, FireIcon, MoonIcon, SunIcon } from '@heroicons/react/24/outline'
import type { ComponentType, SVGProps } from 'react'

import { isSameMood, type Mood } from '@/lib/mood'

export type TileColor = 'accent' | 'blue' | 'green' | 'orange' | 'red' | 'yellow'

type StartingPoint = {
  name: 'eveningLounge' | 'focus' | 'lateNightBar' | 'lunchRush' | 'morningCoffee'
  mood: Mood
  isPlace: boolean
  color: TileColor
  Icon: ComponentType<SVGProps<SVGSVGElement>>
}

export const startingPoints: StartingPoint[] = [
  {
    name: 'morningCoffee',
    Icon: SunIcon,
    color: 'yellow',
    isPlace: false,
    mood: { valence: 0.5, energy: -0.3, texture: -0.6 },
  },
  {
    name: 'lunchRush',
    Icon: BoltIcon,
    color: 'orange',
    isPlace: false,
    mood: { valence: 0.6, energy: 0.6, texture: 0.1 },
  },
  {
    name: 'eveningLounge',
    Icon: FireIcon,
    color: 'red',
    isPlace: false,
    mood: { valence: 0.4, energy: -0.1, texture: -0.3 },
  },
  {
    name: 'lateNightBar',
    Icon: MoonIcon,
    color: 'blue',
    isPlace: true,
    mood: { valence: 0.2, energy: 0.5, texture: 0.7 },
  },
  {
    name: 'focus',
    Icon: EyeIcon,
    color: 'green',
    isPlace: false,
    mood: { valence: 0.1, energy: -0.6, texture: 0.2 },
  },
]

export function findStartingPoint(mood: Mood): StartingPoint | undefined {
  return startingPoints.find((point) => isSameMood(point.mood, mood))
}
