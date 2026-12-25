import type { Player } from '@/lib/player/player-state'

const secondsForStep = 5
const volumeStep = 0.1

type KeyName = 'space' | 'left' | 'right' | 'up' | 'down'

type PlayerKey = {
  key: string
  name: KeyName
  withShift: boolean
  label:
    | 'keys.toggle'
    | 'keys.back'
    | 'keys.forward'
    | 'keys.louder'
    | 'keys.quieter'
    | 'next'
    | 'previous'
  use: (player: Player) => void
}

export const playerKeys: readonly PlayerKey[] = [
  {
    key: ' ',
    name: 'space',
    withShift: false,
    label: 'keys.toggle',
    use: (player) => player.toggle(),
  },
  {
    key: 'ArrowLeft',
    name: 'left',
    withShift: false,
    label: 'keys.back',
    use: (player) => player.seek(player.position - secondsForStep),
  },
  {
    key: 'ArrowRight',
    name: 'right',
    withShift: false,
    label: 'keys.forward',
    use: (player) => player.seek(player.position + secondsForStep),
  },
  {
    key: 'ArrowLeft',
    name: 'left',
    withShift: true,
    label: 'previous',
    use: (player) => player.previous(),
  },
  {
    key: 'ArrowRight',
    name: 'right',
    withShift: true,
    label: 'next',
    use: (player) => player.next(),
  },
  {
    key: 'ArrowUp',
    name: 'up',
    withShift: true,
    label: 'keys.louder',
    use: (player) => player.setVolume(player.volume + volumeStep),
  },
  {
    key: 'ArrowDown',
    name: 'down',
    withShift: true,
    label: 'keys.quieter',
    use: (player) => player.setVolume(player.volume - volumeStep),
  },
]

const typingPlaces = 'input, select, textarea, [contenteditable], [role=menu], [role=listbox]'
const pressedPlaces = 'button, a, summary'

export function findPlayerKey(event: KeyboardEvent): PlayerKey | undefined {
  const owners = event.key === ' ' ? `${typingPlaces}, ${pressedPlaces}` : typingPlaces
  const isOwned = event.target instanceof Element && event.target.closest(owners) !== null

  if (isOwned || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) {
    return undefined
  }

  return playerKeys.find(({ key, withShift }) => key === event.key && withShift === event.shiftKey)
}
