import { XMarkIcon } from '@heroicons/react/24/outline'
import { motion } from 'motion/react'
import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { fadeOut } from '@/lib/motion'
import type { Song } from '@/lib/player/song'

import { KeysHelp } from './keys-help'
import { NowPlaying } from './now-playing'
import type { ViewTab } from './player-view'
import { QueueList } from './queue-list'
import styles from './side-panel.module.css'
import { ViewChoice } from './view-choice'

type SidePanelProps = {
  song: Song
  tab: ViewTab
  onSelect: (tab: ViewTab) => void
  onClose: () => void
}

const away = { x: 32, opacity: 0 }

export function SidePanel({ song, tab, onSelect, onClose }: SidePanelProps) {
  const text = useTranslations('player')

  return (
    <motion.aside
      className={styles.panel}
      aria-label={text(`view.${tab}`)}
      initial={away}
      animate={{ x: 0, opacity: 1 }}
      exit={{ ...away, transition: fadeOut }}
      transition={{ type: 'spring', duration: 0.3, bounce: 0 }}
    >
      <div className={styles.header}>
        <div className={styles.choice}>
          <ViewChoice tab={tab} onSelect={onSelect} />
        </div>

        <span className={styles.buttons}>
          <KeysHelp />

          <IconButton label={text('close')} look="player" Icon={XMarkIcon} onClick={onClose} />
        </span>
      </div>

      <div key={tab} className={styles.content} data-view={tab}>
        {tab === 'now' ? <NowPlaying song={song} /> : <QueueList current={song} />}
      </div>
    </motion.aside>
  )
}
