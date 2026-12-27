import { useTranslations } from 'next-intl'
import { useId } from 'react'

import { drawLogoBars } from './draw-logo-bars'
import { drawLogoWord } from './draw-logo-word'
import { logoArea } from './logo-bars'
import styles from './logo.module.css'

export function LogoPicture({ name }: { name: string }) {
  const id = useId()

  return (
    <svg className={styles.logo} viewBox={logoArea} role="img" aria-label={name}>
      {drawLogoBars(id)}

      {drawLogoWord()}
    </svg>
  )
}

export function Logo() {
  const text = useTranslations('app')

  return <LogoPicture name={text('name')} />
}
