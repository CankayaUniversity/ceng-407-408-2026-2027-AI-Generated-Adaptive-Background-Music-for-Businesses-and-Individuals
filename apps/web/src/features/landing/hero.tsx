import { useTranslations } from 'next-intl'

import { NightBackdrop } from '@/components/night-backdrop'

import { Guide } from './guide'
import { HeroWaves } from './hero-waves'
import styles from './hero.module.css'

export function Hero() {
  const text = useTranslations('landing')

  return (
    <div className={styles.hero}>
      <NightBackdrop />

      <HeroWaves />

      <h1 className={styles.title}>
        {text.rich('title', {
          accent: (words) => <span className={styles.highlight}>{words}</span>,
        })}
      </h1>

      <p className={styles.description}>{text('description')}</p>

      <div className={styles.actions}>
        <Guide />
      </div>
    </div>
  )
}
