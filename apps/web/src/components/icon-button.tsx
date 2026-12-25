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
  isMain?: boolean
}

export function IconButton({
  label,
  Icon,
  isPressed,
  isMain = false,
  className,
  ...button
}: IconButtonProps) {
  return (
    <Tooltip text={label}>
      <button
        type="button"
        {...button}
        className={clsx(styles.button, isMain && styles.main, className)}
        aria-label={label}
        aria-pressed={isPressed}
      >
        <Icon aria-hidden="true" />
      </button>
    </Tooltip>
  )
}
