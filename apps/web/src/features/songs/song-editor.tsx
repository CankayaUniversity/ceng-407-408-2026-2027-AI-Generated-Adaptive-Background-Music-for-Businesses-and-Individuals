import { MusicalNoteIcon, TrashIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { IconButton } from '@/components/icon-button'
import { TextArea } from '@/components/text-area'
import type { Schema } from '@/lib/api/schema-type'
import { longestSongDescription } from '@/lib/limits'
import { useFailureText } from '@/lib/use-failure-text'

import styles from './song-editor.module.css'

type SongEditorProps = {
  song: Schema<'PlannedSong'>
  description: string
  failure: Schema<'FailureReason'> | null
  canMake: boolean
  onChange: (description: string) => void
  onRemove: () => void
  onMake: () => void
}

export function SongEditor({
  song,
  description,
  failure,
  canMake,
  onChange,
  onRemove,
  onMake,
}: SongEditorProps) {
  const text = useTranslations()
  const describeFailure = useFailureText()
  const { number, title, genre, tempo } = song

  return (
    <div className={styles.editor}>
      <div className={styles.head}>
        <span className={styles.number}>{number}</span>

        <div>
          <h3 className={styles.title}>{title}</h3>

          <p className={styles.details}>
            {[text(`genres.${genre}`), text('plan.tempo', { tempo })].join(' · ')}
          </p>
        </div>

        <IconButton
          label={`${text('plan.remove')}: ${title}`}
          Icon={TrashIcon}
          onClick={onRemove}
        />
      </div>

      <TextArea
        label={text('plan.describe', { title })}
        problem={failure ? describeFailure(failure) : undefined}
        longest={longestSongDescription}
        value={description}
        onChange={onChange}
      />

      <div className={styles.action}>
        <Button
          aria-label={`${text(failure ? 'shared.tryAgain' : 'plan.make')}: ${title}`}
          disabled={!canMake || description.trim() === ''}
          onClick={onMake}
        >
          <MusicalNoteIcon aria-hidden="true" />

          {text(failure ? 'shared.tryAgain' : 'plan.make')}
        </Button>
      </div>
    </div>
  )
}
