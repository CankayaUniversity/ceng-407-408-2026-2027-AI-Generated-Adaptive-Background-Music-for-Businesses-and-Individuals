'use client'

import { clsx } from 'clsx'
import { useTranslations } from 'next-intl'
import { Activity } from 'react'

import { FadeLayer } from '@/components/fade-layer'
import { PlanningCard } from '@/components/planning-card'
import { SoftChange } from '@/components/soft-change'
import { StepPlace } from '@/components/step-place'
import { TwoColumns } from '@/components/two-columns'
import { useStartPlan } from '@/components/use-start-plan'
import { WaitingCard } from '@/components/waiting-card'
import type { Schema } from '@/lib/api/schema-type'
import { usePhotoPreview } from '@/lib/use-photo-preview'

import { isAutomatic, useCamera } from './camera-store'
import { ClosestSongs } from './closest-songs'
import { EarlierMoods } from './earlier-moods'
import styles from './mood-analysis.module.css'
import { MoodResult } from './mood-result'
import { RoomCard } from './room-card'
import { forgetRoom, useRoom, type Room } from './room-store'
import { useRoomReading } from './use-room-reading'

type Step =
  | { name: 'planning' }
  | { name: 'reading'; source: 'photo' | 'words' }
  | { name: 'result'; room: Room }
  | { name: 'show' }

export function MoodAnalysis() {
  const text = useTranslations()
  const room = useRoom()
  const reading = useRoomReading()
  const isFollowing = isAutomatic(useCamera())
  const chosen = usePhotoPreview()
  const { isWaiting: isPlanning, startPlan } = useStartPlan()

  function findStep(): Step {
    if (reading.source) {
      return { name: 'reading', source: reading.source }
    }

    if (isPlanning) {
      return { name: 'planning' }
    }

    if (room) {
      return { name: 'result', room }
    }

    return isFollowing ? { name: 'reading', source: 'photo' } : { name: 'show' }
  }

  const step = findStep()

  function plan(wanted: Schema<'NewPlan'>) {
    chosen.removePhoto()
    startPlan(wanted)
  }

  function showAnotherRoom() {
    chosen.removePhoto()
    forgetRoom()
  }

  function findLabel() {
    switch (step.name) {
      case 'show':
        return ''
      case 'reading':
        return text('mood.waiting')
      case 'planning':
        return text('plan.waiting')
      case 'result':
        return step.room.found.name
    }
  }

  function showStep() {
    switch (step.name) {
      case 'show':
        return null
      case 'reading':
        return (
          <WaitingCard
            title={text('mood.waiting')}
            description={text(`mood.reading.${step.source}`)}
          />
        )
      case 'planning':
        return <PlanningCard />
      case 'result':
        return (
          <MoodResult
            room={step.room}
            photo={chosen.preview}
            onPlan={plan}
            onOther={isFollowing ? undefined : showAnotherRoom}
          />
        )
    }
  }

  const place = step.name === 'result' ? step.room.found : step.name

  return (
    <div className={clsx(styles.page, !isFollowing && styles.beside)}>
      <div className={styles.current}>
        <StepPlace step={isFollowing ? 'show' : place} label={findLabel()}>
          <TwoColumns>
            <Activity mode={isFollowing || step.name === 'show' ? 'visible' : 'hidden'}>
              <RoomCard reading={reading} chosen={chosen} />
            </Activity>

            {step.name !== 'show' && (
              <FadeLayer>
                <SoftChange name={step.name}>{showStep()}</SoftChange>
              </FadeLayer>
            )}
          </TwoColumns>
        </StepPlace>

        {step.name === 'result' && <ClosestSongs mood={step.room.chosen} />}
      </div>

      <EarlierMoods onUse={chosen.removePhoto} />
    </div>
  )
}
