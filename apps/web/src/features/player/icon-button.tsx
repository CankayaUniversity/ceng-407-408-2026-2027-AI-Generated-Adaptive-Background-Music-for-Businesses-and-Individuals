import { clsx } from 'clsx'
import type { ComponentType, SVGProps } from 'react'

import styles from './icon-button.module.css'

type IconButtonProps = {
  label: string
  Icon: ComponentType<SVGProps<SVGSVGElement>>
  onClick: () => void
  isPressed?: boolean
  isMain?: boolean
  className?: string | undefined
}

export function IconButton({
  label,
  Icon,
  onClick,
  isPressed,
  isMain,
  className,
}: IconButtonProps) {
  return (
    <button
      type="button"
      className={clsx(styles.button, isMain && styles.main, className)}
      aria-label={label}
      aria-pressed={isPressed}
      title={label}
      onClick={onClick}
    >
      <Icon aria-hidden="true" />
    </button>
  )
}
