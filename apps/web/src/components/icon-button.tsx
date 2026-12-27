'use client'

import { clsx } from 'clsx'
import type { ComponentProps, ComponentType, SVGProps } from 'react'

import styles from './icon-button.module.css'
import { Tooltip } from './tooltip'

type IconButtonProps = Omit<
  ComponentProps<'button'>,
  'aria-label' | 'aria-pressed' | 'children'
> & {
  label: string
  Icon: ComponentType<SVGProps<SVGSVGElement>>
  isPressed?: boolean
  look?: 'standard' | 'player' | 'play'
}

export function IconButton({
  label,
  Icon,
  isPressed,
  look = 'standard',
  className,
  ...button
}: IconButtonProps) {
  return (
    <Tooltip text={label}>
      <button
        type="button"
        {...button}
        className={clsx(styles.button, styles[look], className)}
        aria-label={label}
        aria-pressed={isPressed}
      >
        <Icon aria-hidden="true" />
      </button>
    </Tooltip>
  )
}
