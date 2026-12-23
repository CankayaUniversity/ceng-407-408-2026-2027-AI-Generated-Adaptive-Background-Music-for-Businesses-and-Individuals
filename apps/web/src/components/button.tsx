import type { ComponentProps } from 'react'

import styles from './button.module.css'

type ButtonProps = ComponentProps<'button'> & {
  look?: 'primary' | 'quiet' | 'wide primary'
}

export function Button({ look, ...button }: ButtonProps) {
  const looks = look?.split(' ').map((name) => styles[name]) ?? []

  return <button type="button" {...button} className={[styles.button, ...looks].join(' ')} />
}
