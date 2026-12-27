import { TrashIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { MoodCover } from '@/components/mood-cover'
import { IconButton } from '@/components/icon-button'
import type { Schema } from '@/lib/api/schema-type'
import { useTimeTexts } from '@/lib/use-time-texts'

import styles from './mood-row.module.css'

type MoodRowProps = {
  mood: Schema<'SavedMood'>
  onUse: () => void
  onDelete: () => void
}

export function MoodRow({ mood, onUse, onDelete }: MoodRowProps) {
  const text = useTranslations('mood.earlier')
  const { writeMoment } = useTimeTexts()

  return (
    <li className={styles.row}>
      <MoodCover id={mood.id} mood={mood} />

      <div>
        <p className={styles.name}>{mood.name}</p>

        <p className={styles.summary}>{mood.summary}</p>

        <p className={styles.time}>{writeMoment(mood.created_at)}</p>
      </div>

      <div className={styles.actions}>
        <Button aria-label={`${text('use')}: ${mood.name}`} onClick={onUse}>
          {text('use')}
        </Button>

        <IconButton label={`${text('delete')}: ${mood.name}`} Icon={TrashIcon} onClick={onDelete} />
      </div>
    </li>
  )
}
