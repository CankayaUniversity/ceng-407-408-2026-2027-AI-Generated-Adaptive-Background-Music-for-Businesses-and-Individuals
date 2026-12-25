import { clsx } from 'clsx'

import styles from './button.module.css'

export type ButtonLook = 'danger' | 'primary' | 'quiet'

export function chooseButtonClass(look?: ButtonLook, isWide?: boolean) {
  return clsx(styles.button, look && styles[look], isWide && styles.wide)
}
