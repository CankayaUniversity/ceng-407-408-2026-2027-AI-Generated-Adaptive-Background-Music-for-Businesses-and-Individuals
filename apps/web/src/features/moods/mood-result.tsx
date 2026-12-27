import { ArrowPathIcon, MusicalNoteIcon } from '@heroicons/react/24/outline'
import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { MainAction } from '@/components/main-action'
import { MoodCover } from '@/components/mood-cover'
import { MoodTuning } from '@/components/mood-tuning'
import { OptionsPanel } from '@/components/options-panel'
import { SoundChoices } from '@/components/sound-choices'
import { StepCard } from '@/components/step-card'
import { Tags } from '@/components/tags'
import type { Schema } from '@/lib/api/schema-type'
import { listRoomTags } from '@/lib/mood'
import { usualSound, writeSound } from '@/lib/song-sound'

import styles from './mood-result.module.css'
import { PhotoPrivacy } from './photo-privacy'
import { changeRoom, isChanged, type Room } from './room-store'

type MoodResultProps = {
  room: Room
  photo: string | undefined
  onPlan: (plan: Schema<'NewPlan'>) => void
  onOther: (() => void) | undefined
}

export function MoodResult({ room, photo, onPlan, onOther }: MoodResultProps) {
  const text = useTranslations('mood')
  const vocals = useTranslations('songSound.vocals')
  const locale = useLocale()
  const [sound, setSound] = useState(usualSound)
  const { found, chosen } = room
  const { place, name, summary, tags } = found
  const vocalsTag = vocals(sound.hasVocals ? 'with' : 'without').toLocaleLowerCase(locale)

  return (
    <StepCard>
      <div className={styles.picture}>
        {photo ? (
          <Image src={photo} alt={text('photo.chosen')} fill unoptimized />
        ) : (
          <MoodCover id={found.name} mood={found} look="tile" />
        )}
      </div>

      <div>
        <h2 className={styles.name}>{name}</h2>

        <p className={styles.summary}>{summary}</p>
      </div>

      <Tags tags={[...listRoomTags(found), vocalsTag]} />

      <MainAction>
        <Button
          look="primary"
          onClick={() =>
            onPlan({ ...chosen, ...writeSound(sound), mood_name: name, place, summary, tags })
          }
        >
          <MusicalNoteIcon aria-hidden="true" />

          {text('result.plan')}
        </Button>

        <OptionsPanel>
          <SoundChoices
            sound={sound}
            onChange={(change) => setSound((current) => ({ ...current, ...change }))}
          />

          <MoodTuning
            mood={chosen}
            resetLabel={text('result.reset')}
            canReset={isChanged(room)}
            onChange={changeRoom}
            onReset={() => changeRoom(found)}
          />
        </OptionsPanel>
      </MainAction>

      {(photo || onOther) && (
        <div className={styles.footer}>
          {photo && <PhotoPrivacy>{text('result.privacy')}</PhotoPrivacy>}

          {onOther && (
            <Button look="quiet" onClick={onOther}>
              <ArrowPathIcon aria-hidden="true" />

              {text('result.other')}
            </Button>
          )}
        </div>
      )}
    </StepCard>
  )
}
