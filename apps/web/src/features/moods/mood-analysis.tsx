'use client'

import { SparklesIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useCallback, useState } from 'react'

import { EmptyState } from '@/components/empty-state'
import { TwoColumns } from '@/components/two-columns'

import { MoodResult } from './mood-result'
import { PhotoCard } from './photo-card'
import { useAnalysis } from './use-analysis'
import { usePhotoPreview } from './use-photo-preview'

export function MoodAnalysis() {
  const text = useTranslations()
  const chosen = usePhotoPreview()
  const analysis = useAnalysis(chosen.photo, chosen.removePhoto)
  const [isAutomatic, setIsAutomatic] = useState(false)
  const stopAutomatic = useCallback(() => setIsAutomatic(false), [])
  const { answer, clear } = analysis

  const startAutomatic = useCallback(() => {
    clear()
    setIsAutomatic(true)
  }, [clear])

  const isReading = analysis.isWaiting || (isAutomatic && !answer)

  const problem = answer?.name === 'failed' ? (answer.message ?? text('mood.failed')) : undefined

  return (
    <TwoColumns>
      <PhotoCard
        chosen={chosen}
        isWaiting={analysis.isWaiting}
        problem={problem}
        onAnalyze={analysis.analyze}
        automatic={{
          isOn: isAutomatic,
          start: startAutomatic,
          stop: stopAutomatic,
          read: analysis.readAutomatically,
        }}
      />

      <div aria-live="polite">
        {answer?.name === 'done' ? (
          <MoodResult key={answer.mood.level} mood={answer.mood} onChoose={stopAutomatic} />
        ) : (
          <EmptyState
            look="quiet"
            title={isReading ? text('mood.waiting') : text('shared.noMood')}
            description={
              isReading ? text('mood.waitingDescription') : text('mood.noMoodDescription')
            }
            icon={<SparklesIcon />}
          />
        )}
      </div>
    </TwoColumns>
  )
}
