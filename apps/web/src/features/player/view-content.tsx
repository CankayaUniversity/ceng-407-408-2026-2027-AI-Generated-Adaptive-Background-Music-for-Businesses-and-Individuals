import { PlusIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { ChoiceGroup } from '@/components/choice-group'
import { Cover } from '@/components/cover'

import { IconButton } from './icon-button'
import { LyricsView } from './lyrics-view'
import { usePlayer } from './player-provider'
import { viewTabs, type ViewTab } from './player-view'
import { QueueList } from './queue-list'
import { songMoods } from './songs'
import styles from './view-content.module.css'

type ViewContentProps = {
  tab: ViewTab
  onSelect: (tab: ViewTab) => void
}

export function ViewContent({ tab, onSelect }: ViewContentProps) {
  const text = useTranslations('player')
  const { playlist, change } = usePlayer()
  const { current } = playlist

  if (!current) {
    return null
  }

  return (
    <div className={styles.content}>
      <ChoiceGroup
        label={text('views')}
        look="tabs"
        choices={viewTabs.map((value) => ({ value, label: text(`view.${value}`) }))}
        value={tab}
        onChange={onSelect}
      />

      {tab === 'now' && (
        <div className={styles.now}>
          <Cover mood={songMoods[current]} />

          <strong>{text(`songs.${current}`)}</strong>

          <IconButton
            label={text('addToQueue')}
            Icon={PlusIcon}
            onClick={() => change({ type: 'enqueue', song: current })}
          />
        </div>
      )}

      {tab === 'queue' && <QueueList />}

      {tab === 'lyrics' && <LyricsView />}
    </div>
  )
}
