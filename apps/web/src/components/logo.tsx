import { useTranslations } from 'next-intl'
import { useId } from 'react'

import { drawLogoBars } from './draw-logo-bars'
import { LogoWord } from './logo-word'
import styles from './logo.module.css'

export function LogoPicture({ name }: { name: string }) {
  const id = useId()

  return (
    <svg className={styles.logo} viewBox="205 190 1595 315" role="img" aria-label={name}>
      {drawLogoBars(id)}

      <LogoWord />
    </svg>
  )
}

export function Logo() {
  const text = useTranslations('app')

  return <LogoPicture name={text('name')} />
}
