import { ArrowPathIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { LoadingBars } from '@/components/loading-bars'
import { MoodSliders } from '@/components/mood-sliders'
import { TextArea } from '@/components/text-area'
import { longestWish } from '@/lib/limits'
import { isSameMood, neutralMood } from '@/lib/mood'

import styles from './mood-choice.module.css'
import type { WishesForm } from './use-wishes'

export function MoodChoice({ form }: { form: WishesForm }) {
  const text = useTranslations('create')
  const { wishes, isUnknown, change } = form

  return (
    <>
      {isUnknown ? (
        <LoadingBars />
      ) : (
        <MoodSliders mood={wishes.mood} onChange={(mood) => change({ mood, room: wishes.room })} />
      )}

      <div className={styles.reset}>
        <Button
          look="quiet"
          disabled={isUnknown || isSameMood(wishes.mood, neutralMood)}
          onClick={() => change({ mood: neutralMood, room: null })}
        >
          <ArrowPathIcon aria-hidden="true" />

          {text('reset')}
        </Button>
      </div>

      <TextArea
        label={text('vibe')}
        isOptional
        example={text('vibeExample')}
        longest={longestWish}
        value={wishes.words}
        onChange={(words) => change({ words })}
      />
    </>
  )
}
