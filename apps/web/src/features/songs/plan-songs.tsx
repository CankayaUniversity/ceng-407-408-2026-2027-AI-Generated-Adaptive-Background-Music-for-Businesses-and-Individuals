import { DocumentTextIcon, SparklesIcon } from '@heroicons/react/24/outline'
import { AnimatePresence } from 'motion/react'
import { useTranslations } from 'next-intl'
import { useRef } from 'react'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { useMessages } from '@/components/use-messages'
import type { Schema } from '@/lib/api/schema-type'

import { PlanHead } from './plan-head'
import { PlanRow } from './plan-row'
import styles from './plan-songs.module.css'
import { useMakeSongs } from './use-make-songs'
import { usePlanChanges } from './use-plan-changes'
import { useSongLimits } from './use-song-limits'

type PlanSongsProps = {
  plan: Schema<'Plan'>
  reload: () => Promise<unknown>
  onPlanAgain: () => void
}

export function PlanSongs({ plan, reload, onPlanAgain }: PlanSongsProps) {
  const text = useTranslations('plan')
  const { showUndo } = useMessages()
  const list = useRef<HTMLUListElement>(null)
  const { count, message } = useSongLimits()
  const { sent, makeSongs } = useMakeSongs(plan.id, reload)
  const { shown, planned, describe, remove, bringBack } = usePlanChanges(plan)
  const possible = planned.slice(0, count ?? 0)

  function removeSong({ number, title }: Schema<'PlannedSong'>) {
    remove(number)
    list.current?.focus()
    showUndo(text('removed', { title }), () => bringBack(number))
  }

  return (
    <Card
      title={text('title')}
      icon={<DocumentTextIcon aria-hidden="true" />}
      description={text('description')}
    >
      <div className={styles.content}>
        <PlanHead songs={shown.map(({ song }) => song)} onPlanAgain={onPlanAgain} />

        <ul ref={list} className={styles.songs} aria-label={text('title')} tabIndex={-1}>
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map(({ song, description }) => (
              <PlanRow
                key={song.number}
                song={song}
                description={description}
                canMake={count !== 0 && !sent.includes(song.number)}
                onChange={(changed) => describe(song.number, changed)}
                onRemove={() => removeSong(song)}
                onMake={() => void makeSongs([{ song, description }])}
              />
            ))}
          </AnimatePresence>
        </ul>

        {shown.length === 0 && <p>{text('empty')}</p>}

        {possible.length > 1 && (
          <Button
            look="primary"
            isWide
            disabled={
              sent.length > 0 || possible.some(({ description }) => description.trim() === '')
            }
            onClick={() => void makeSongs(possible)}
          >
            <SparklesIcon aria-hidden="true" />

            {text('makeAll', { count: possible.length })}
          </Button>
        )}

        {possible.length > 1 && possible.length < planned.length && (
          <p className={styles.limits}>{text('someFirst', { count: possible.length })}</p>
        )}

        {planned.length > 0 && <p className={styles.limits}>{message}</p>}
      </div>
    </Card>
  )
}
