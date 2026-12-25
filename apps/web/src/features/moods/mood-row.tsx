import { TrashIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { Cover } from '@/components/cover'
import { IconButton } from '@/components/icon-button'
import type { Schema } from '@/lib/api/schema-type'
import { useTimeTexts } from '@/lib/use-time-texts'
import { useMoodWords } from '@/lib/use-mood-words'

import styles from './mood-row.module.css'

type MoodRowProps = {
  mood: Schema<'SavedMood'>
  onUse: () => void
  onDelete: () => void
}

export function MoodRow({ mood, onUse, onDelete }: MoodRowProps) {
  const text = useTranslations('mood.earlier')
  const { writeMoment } = useTimeTexts()
  const words = useMoodWords(mood).map(({ word }) => word)

  return (
    <li className={styles.row}>
      <Cover mood={mood} />

      <div>
        <p className={styles.summary}>{mood.summary}</p>

        <p className={styles.details}>{[writeMoment(mood.created_at), ...words].join(' · ')}</p>
      </div>

      <div className={styles.actions}>
        <Button aria-label={`${text('use')}: ${mood.summary}`} onClick={onUse}>
          {text('use')}
        </Button>

        <IconButton
          label={`${text('delete')}: ${mood.summary}`}
          Icon={TrashIcon}
          onClick={onDelete}
        />
      </div>
    </li>
  )
}
