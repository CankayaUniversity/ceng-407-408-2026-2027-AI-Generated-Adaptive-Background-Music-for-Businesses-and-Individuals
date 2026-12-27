import { useTranslations } from 'next-intl'

import { LoadingBars } from '@/components/loading-bars'
import { MoodTuning } from '@/components/mood-tuning'
import { OptionsPanel } from '@/components/options-panel'
import { SoundChoices } from '@/components/sound-choices'
import { TextArea } from '@/components/text-area'
import { longestWish } from '@/lib/limits'
import { isSameMood, neutralMood, pickMood } from '@/lib/mood'

import { EarlierRooms } from './earlier-rooms'
import type { WishesForm } from './use-wishes'
import { startFromMood, startFromRoom } from './wishes'

export function WishOptions({ form }: { form: WishesForm }) {
  const text = useTranslations('create')
  const { rooms, wishes, isUnknown, change } = form
  const start = wishes.room ? pickMood(wishes.room) : neutralMood

  return (
    <OptionsPanel>
      <SoundChoices sound={wishes} onChange={change} />

      {isUnknown ? (
        <LoadingBars />
      ) : (
        <MoodTuning
          mood={wishes.mood}
          resetLabel={text('reset')}
          canReset={!isSameMood(wishes.mood, start)}
          onChange={(mood) => change(startFromMood(mood, wishes.room))}
          onReset={() => change(startFromMood(start, wishes.room))}
        />
      )}

      <TextArea
        label={text('vibe')}
        isOptional
        example={text('vibeExample')}
        longest={longestWish}
        value={wishes.words}
        onChange={(words) => change({ words })}
      />

      <EarlierRooms rooms={rooms ?? []} onChoose={(room) => change(startFromRoom(room))} />
    </OptionsPanel>
  )
}
