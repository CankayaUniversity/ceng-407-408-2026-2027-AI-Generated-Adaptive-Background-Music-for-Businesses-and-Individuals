'use client'

import { SparklesIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { EmptyState } from '@/components/empty-state'
import { TwoColumns } from '@/components/two-columns'

import { MoodResult } from './mood-result'
import { PhotoCard } from './photo-card'
import { useAnalysis } from './use-analysis'
import { usePhotoPreview } from './use-photo-preview'

export function MoodAnalysis() {
  const text = useTranslations()
  const chosen = usePhotoPreview()
  const { answer, isWaiting, analyze } = useAnalysis(chosen.photo, chosen.removePhoto)

  const problem = answer?.name === 'failed' ? (answer.message ?? text('mood.failed')) : undefined

  return (
    <TwoColumns>
      <PhotoCard chosen={chosen} isWaiting={isWaiting} problem={problem} onAnalyze={analyze} />

      <div aria-live="polite">
        {answer?.name === 'done' ? (
          <MoodResult mood={answer.mood} />
        ) : (
          <EmptyState
            look="quiet"
            title={isWaiting ? text('mood.waiting') : text('shared.noMood')}
            description={
              isWaiting ? text('mood.waitingDescription') : text('mood.noMoodDescription')
            }
            icon={<SparklesIcon />}
          />
        )}
      </div>
    </TwoColumns>
  )
}
