import { motion } from 'motion/react'
import { useTranslations } from 'next-intl'

import { fade } from '@/lib/motion'
import type { Mood } from '@/lib/mood'

import styles from './mood-map.module.css'

type MoodMapProps = {
  mood: Mood
  arrives?: boolean
}

const arrival = { ...fade, duration: 0.5, delay: 0.12 }

export function MoodMap({ mood, arrives = false }: MoodMapProps) {
  const text = useTranslations('moodAxes')
  const x = mood.valence * 78
  const y = -mood.energy * 78

  return (
    <svg className={styles.map} viewBox="0 0 220 220" aria-hidden="true">
      <circle className={styles.glow} cx="110" cy="110" r="86" />

      <path className={styles.axis} d="M22 110H198M110 22V198" />

      <text x="110" y="14">
        {text('energy.veryHigh')}
      </text>

      <text x="110" y="214">
        {text('energy.veryLow')}
      </text>

      <text x="22" y="102">
        {text('valence.veryLow')}
      </text>

      <text x="198" y="102">
        {text('valence.veryHigh')}
      </text>

      <motion.g
        initial={arrives ? { x: -x, y: -y } : false}
        animate={{ x: 0, y: 0 }}
        transition={arrival}
      >
        <motion.g initial={false} animate={{ x, y }} transition={fade}>
          <circle className={styles.halo} cx="110" cy="110" r="12" />

          <circle className={styles.dot} cx="110" cy="110" r="6" />
        </motion.g>
      </motion.g>
    </svg>
  )
}
