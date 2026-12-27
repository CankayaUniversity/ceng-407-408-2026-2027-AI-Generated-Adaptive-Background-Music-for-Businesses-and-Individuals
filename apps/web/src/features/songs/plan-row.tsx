import { motion } from 'motion/react'
import type { Ref } from 'react'

import { SoftChange } from '@/components/soft-change'
import { SongList } from '@/components/song-list/song-list'
import { SongProgress } from '@/components/song-status/song-progress'
import type { Schema } from '@/lib/api/schema-type'
import { fade, fadeOut } from '@/lib/motion'

import styles from './plan-row.module.css'
import { SongEditor } from './song-editor'
import { findStage } from './song-stage'

type PlanRowProps = {
  ref?: Ref<HTMLLIElement>
  position: number
  song: Schema<'PlannedSong'>
  description: string
  canMake: boolean
  onChange: (description: string) => void
  onRemove: () => void
  onMake: () => void
}

export function PlanRow({ ref, song, ...editor }: PlanRowProps) {
  const stage = findStage(song)

  function showStage() {
    switch (stage.name) {
      case 'planned':
        return <SongEditor song={song} failure={null} {...editor} />
      case 'failed':
        return <SongEditor song={song} failure={stage.reason} {...editor} />
      case 'waiting':
      case 'working':
        return (
          <div className={styles.status}>
            <SongProgress title={song.title} status={stage.status} />
          </div>
        )
      case 'ready':
        return (
          <div className={styles.ready}>
            <SongList songs={[stage.song]} />
          </div>
        )
    }
  }

  return (
    <motion.li
      ref={ref}
      layout="position"
      exit={{ opacity: 0, transition: fadeOut }}
      transition={fade}
    >
      <SoftChange name={stage.name}>{showStage()}</SoftChange>
    </motion.li>
  )
}
