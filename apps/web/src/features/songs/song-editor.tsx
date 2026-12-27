import { ChevronDownIcon, MusicalNoteIcon, TrashIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { TextArea } from '@/components/text-area'
import type { Schema } from '@/lib/api/schema-type'
import { longestSongDescription } from '@/lib/limits'
import { useFailureText } from '@/lib/use-failure-text'

import styles from './song-editor.module.css'

type SongEditorProps = {
  position: number
  song: Schema<'PlannedSong'>
  description: string
  failure: Schema<'FailureReason'> | null
  canMake: boolean
  onChange: (description: string) => void
  onRemove: () => void
  onMake: () => void
}

export function SongEditor({
  position,
  song: { title, genre },
  description,
  failure,
  canMake,
  onChange,
  onRemove,
  onMake,
}: SongEditorProps) {
  const text = useTranslations()
  const describeFailure = useFailureText()
  const makeLabel = text(failure ? 'shared.tryAgain' : 'plan.make')

  return (
    <details open={failure !== null}>
      <summary className={styles.head}>
        <span className={styles.number}>{position}</span>

        <div className={styles.texts}>
          <h3 className={styles.title}>{title}</h3>

          <p className={styles.genre}>{text(`genres.${genre}`)}</p>
        </div>

        <ChevronDownIcon className={styles.arrow} aria-hidden="true" />
      </summary>

      <div className={styles.editor}>
        <TextArea
          label={text('plan.describe', { title })}
          problem={failure ? describeFailure(failure) : undefined}
          longest={longestSongDescription}
          value={description}
          onChange={onChange}
        />

        <div className={styles.actions}>
          <Button look="quiet" aria-label={`${text('plan.remove')}: ${title}`} onClick={onRemove}>
            <TrashIcon aria-hidden="true" />

            {text('plan.remove')}
          </Button>

          <Button
            aria-label={`${makeLabel}: ${title}`}
            disabled={!canMake || description.trim() === ''}
            onClick={onMake}
          >
            <MusicalNoteIcon aria-hidden="true" />

            {makeLabel}
          </Button>
        </div>
      </div>
    </details>
  )
}
