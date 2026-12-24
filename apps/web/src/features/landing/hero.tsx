import { PlayIcon } from '@heroicons/react/24/solid'
import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { Cover } from '@/components/cover'
import { NightBackdrop } from '@/components/night-backdrop'

import styles from './hero.module.css'

const calm = { valence: 0.4, texture: -0.8, energy: -0.6 }
const friendly = { valence: 0.6, texture: -0.4, energy: 0.2 }
const electric = { valence: 0.2, texture: 0.9, energy: 0.7 }

export function Hero() {
  const text = useTranslations('landing')

  return (
    <div className={styles.hero}>
      <NightBackdrop />

      <div className={styles.covers}>
        <Cover mood={calm} />

        <Cover mood={friendly} />

        <Cover mood={electric} />
      </div>

      <h1 className={styles.title}>
        {text.rich('title', {
          accent: (words) => <span className={styles.highlight}>{words}</span>,
        })}
      </h1>

      <p className={styles.description}>{text('description')}</p>

      <ButtonLink href="/home">
        <PlayIcon />

        {text('start')}
      </ButtonLink>
    </div>
  )
}
