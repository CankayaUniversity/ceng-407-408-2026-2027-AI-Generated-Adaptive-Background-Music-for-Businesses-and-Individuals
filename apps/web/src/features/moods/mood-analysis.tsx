'use client'

import { SparklesIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useRef } from 'react'

import { Card } from '@/components/card'
import { EmptyState } from '@/components/empty-state'
import { SoftChange } from '@/components/soft-change'
import { TwoColumns } from '@/components/two-columns'
import { bringIntoView } from '@/lib/bring-into-view'
import { keepInPlace } from '@/lib/keep-in-place'

import { isAutomatic, useCamera } from './camera-store'
import { ClosestSongs } from './closest-songs'
import { EarlierMoods } from './earlier-moods'
import { Listening } from './listening'
import styles from './mood-analysis.module.css'
import { MoodResult } from './mood-result'
import { RoomCard } from './room-card'
import { useRoom } from './room-store'
import { useRoomReading } from './use-room-reading'

export function MoodAnalysis() {
  const text = useTranslations()
  const room = useRoom()
  const reading = useRoomReading()
  const camera = useCamera()
  const result = useRef<HTMLDivElement>(null)

  const source = reading.source ?? (isAutomatic(camera) && !room ? 'photo' : null)
  const showResult = () => result.current && bringIntoView(result.current)

  function removePhoto(remove: () => void) {
    if (result.current) {
      keepInPlace(result.current, remove)
    } else {
      remove()
    }
  }

  function showState() {
    if (source) {
      return (
        <SoftChange name="reading">
          <Card
            title={text('mood.waiting')}
            icon={<SparklesIcon aria-hidden="true" />}
            description={text(`mood.reading.${source}`)}
          >
            <Listening />
          </Card>
        </SoftChange>
      )
    }

    return room ? (
      <SoftChange name="room">
        <MoodResult room={room} />
      </SoftChange>
    ) : (
      <SoftChange name="nothing">
        <EmptyState
          look="quiet"
          title={text('shared.noMood')}
          description={text('mood.noMoodDescription')}
          icon={<SparklesIcon aria-hidden="true" />}
        />
      </SoftChange>
    )
  }

  return (
    <>
      <TwoColumns>
        <RoomCard reading={reading} onSent={showResult} onRead={removePhoto} />

        <div ref={result} className={styles.result} aria-live="polite">
          {showState()}
        </div>
      </TwoColumns>

      {room && !source && <ClosestSongs mood={room.chosen} />}

      <EarlierMoods onUse={showResult} />
    </>
  )
}
