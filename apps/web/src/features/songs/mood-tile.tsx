import { clsx } from 'clsx'
import type { ComponentType, SVGProps } from 'react'

import styles from './mood-tile.module.css'
import type { TileColor } from './starting-points'

type MoodTileProps = {
  label: string
  Icon: ComponentType<SVGProps<SVGSVGElement>>
  color: TileColor
  isChosen: boolean
  isDisabled?: boolean
  onChoose: () => void
}

export function MoodTile({ label, Icon, color, isChosen, isDisabled, onChoose }: MoodTileProps) {
  return (
    <button
      type="button"
      className={styles.tile}
      aria-pressed={isChosen}
      disabled={isDisabled}
      onClick={onChoose}
    >
      <span className={clsx(styles.icon, styles[color])}>
        <Icon aria-hidden="true" />
      </span>

      {label}
    </button>
  )
}
