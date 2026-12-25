import { CameraIcon, PencilSquareIcon, PhotoIcon, SparklesIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Card } from '@/components/card'
import { ChoiceGroup } from '@/components/choice-group'
import { ProblemText } from '@/components/problem-text'
import { useProblemText } from '@/lib/api/use-problem-text'
import { keepInView } from '@/lib/bring-into-view'
import { usePhotoPreview } from '@/lib/use-photo-preview'

import { isAutomatic, useCamera } from './camera-store'
import { PhotoConsent } from './photo-consent'
import { PhotoForm } from './photo-form'
import styles from './room-card.module.css'
import { usePhotoConsent } from './use-photo-consent'
import { isPhotoRefused, type RoomReading } from './use-room-reading'
import { WordsForm } from './words-form'

type Source = 'camera' | 'upload' | 'words'

const sources: { value: Source; Icon: typeof PhotoIcon }[] = [
  { value: 'upload', Icon: PhotoIcon },
  { value: 'camera', Icon: CameraIcon },
  { value: 'words', Icon: PencilSquareIcon },
]

type RoomCardProps = {
  reading: RoomReading
  onSent: () => void
  onRead: (removePhoto: () => void) => void
}

export function RoomCard({ reading, onSent, onRead }: RoomCardProps) {
  const text = useTranslations('mood')
  const describe = useProblemText()
  const camera = useCamera()
  const consent = usePhotoConsent()
  const chosen = usePhotoPreview()
  const [source, setSource] = useState<Source>(isAutomatic(camera) ? 'camera' : 'upload')
  const [words, setWords] = useState('')

  const isWaiting = reading.source !== null
  const isRefused = isPhotoRefused(reading.problem)

  function forgetPhoto() {
    reading.forget()
    chosen.removePhoto()
  }

  function changeSource(newSource: Source) {
    forgetPhoto()
    setSource(newSource)
  }

  function showForm() {
    if (source === 'words') {
      return (
        <WordsForm
          words={words}
          isWaiting={isWaiting}
          onChange={setWords}
          onSend={(wanted) => {
            reading.readWords(wanted)
            onSent()
          }}
        />
      )
    }

    if (!consent.isGiven || isRefused) {
      return (
        <PhotoConsent
          isWaiting={consent.isWaiting}
          onAgree={() => consent.give(reading.forget)}
          onWords={() => changeSource('words')}
        />
      )
    }

    return (
      <PhotoForm
        source={source}
        chosen={chosen}
        isWaiting={isWaiting}
        onRemove={forgetPhoto}
        onSend={(photo) => {
          reading.readPhoto(photo, () => onRead(chosen.removePhoto))
          onSent()
        }}
      />
    )
  }

  return (
    <Card
      title={text('readRoom')}
      icon={<SparklesIcon aria-hidden="true" />}
      description={text('readRoomDescription')}
    >
      <ChoiceGroup
        label={text('source')}
        look="tabs"
        choices={sources.map(({ value, Icon }) => ({
          value,
          label: text(`sources.${value}`),
          icon: <Icon aria-hidden="true" />,
        }))}
        value={source}
        onChange={changeSource}
      />

      {showForm()}

      {reading.problem !== null && !isRefused && (
        <div ref={keepInView} className={styles.problem}>
          <ProblemText>{describe(reading.problem)}</ProblemText>
        </div>
      )}
    </Card>
  )
}
