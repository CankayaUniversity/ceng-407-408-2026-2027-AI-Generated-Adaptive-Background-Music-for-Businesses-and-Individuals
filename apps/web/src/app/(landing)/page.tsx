import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { Cover } from '@/components/cover'
import { Logo } from '@/components/logo'

import styles from './page.module.css'

const calm = { valence: 0.4, texture: -0.8, energy: -0.6 }
const friendly = { valence: 0.6, texture: -0.4, energy: 0.2 }
const electric = { valence: 0.2, texture: 0.9, energy: 0.7 }

export default function LandingPage() {
  const text = useTranslations('landing')

  return (
    <div className={styles.page}>
      <header>
        <Logo />
      </header>

      <main className={styles.hero}>
        <div className={styles.covers}>
          <Cover mood={calm} />

          <Cover mood={friendly} />

          <Cover mood={electric} />
        </div>

        <h1 className={styles.title}>{text('title')}</h1>

        <p className={styles.description}>{text('description')}</p>

        <ButtonLink href="/home" look="primary">
          {text('open')}
        </ButtonLink>
      </main>
    </div>
  )
}
