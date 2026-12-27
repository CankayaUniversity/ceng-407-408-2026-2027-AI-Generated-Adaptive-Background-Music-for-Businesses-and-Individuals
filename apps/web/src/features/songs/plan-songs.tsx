import { PlayIcon } from '@heroicons/react/24/solid'
import { AnimatePresence } from 'motion/react'
import { useTranslations } from 'next-intl'
import { useRef } from 'react'

import { Button } from '@/components/button'
import { StepCard } from '@/components/step-card'
import { useMessages } from '@/components/use-messages'
import type { Schema } from '@/lib/api/schema-type'
import { usePlayer } from '@/lib/player/player'

import { LimitNote } from './limit-note'
import { MakeButton } from './make-button'
import { PlanHead } from './plan-head'
import { PlanNews } from './plan-news'
import { PlanRow } from './plan-row'
import styles from './plan-songs.module.css'
import { findStage } from './song-stage'
import { useMakeSongs } from './use-make-songs'
import { usePlanChanges } from './use-plan-changes'
import { useSongLimits } from './use-song-limits'

type PlanSongsProps = {
  plan: Schema<'Plan'>
  reload: () => Promise<unknown>
  onChange: () => void
}

export function PlanSongs({ plan, reload, onChange }: PlanSongsProps) {
  const text = useTranslations('plan')
  const shared = useTranslations('shared')
  const play = usePlayer((player) => player.play)
  const { showUndo } = useMessages()
  const list = useRef<HTMLUListElement>(null)
  const { count, message } = useSongLimits()
  const { sent, makeSongs } = useMakeSongs(plan.id, reload)
  const { shown, planned, describe, remove, bringBack } = usePlanChanges(plan)
  const possible = planned.slice(0, count ?? 0)
  const isPartOfPlan = possible.length > 0 && possible.length < planned.length
  const stages = shown.map(({ song }) => findStage(song))
  const ready = stages.flatMap((stage) => (stage.name === 'ready' ? [stage.song] : []))

  function removeSong({ number, title }: Schema<'PlannedSong'>) {
    remove(number)
    list.current?.focus()
    showUndo(text('removed', { title }), () => bringBack(number))
  }

  return (
    <StepCard>
      <PlanHead plan={plan} count={shown.length} onChange={onChange} />

      <PlanNews stages={stages.map(({ name }) => name)} />

      {possible.length > 0 && (
        <MakeButton songs={possible} isSending={sent.length > 0} onMake={makeSongs} />
      )}

      {ready.length > 1 && (
        <Button
          look={possible.length > 0 ? undefined : 'primary'}
          isWide
          onClick={() => play(ready)}
        >
          <PlayIcon aria-hidden="true" />

          {shared('playAll')}
        </Button>
      )}

      {planned.length > 0 && (
        <LimitNote>
          {isPartOfPlan ? text('someFirst', { count: possible.length }) : message}
        </LimitNote>
      )}

      <ul ref={list} className={styles.songs} aria-label={text('title')} tabIndex={-1}>
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map(({ song, description }, index) => (
            <PlanRow
              key={song.number}
              position={index + 1}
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
    </StepCard>
  )
}
