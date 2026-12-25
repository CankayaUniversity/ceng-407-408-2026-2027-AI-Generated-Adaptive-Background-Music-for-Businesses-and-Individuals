import { ArrowUturnLeftIcon, MusicalNoteIcon, SparklesIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { MoodSliders } from '@/components/mood-sliders'
import { Tags } from '@/components/tags'
import { useStartPlan } from '@/components/use-start-plan'

import { MoodMap } from './mood-map'
import styles from './mood-result.module.css'
import { changeRoom, isChanged, type Room } from './room-store'

export function MoodResult({ room }: { room: Room }) {
  const text = useTranslations('mood.result')
  const { isWaiting, startPlan } = useStartPlan()
  const { found, chosen, origin } = room
  const { summary, tags } = found

  return (
    <Card title={text('title')} icon={<SparklesIcon aria-hidden="true" />} description={summary}>
      <div className={styles.content}>
        <Tags tags={tags} />

        <div className={styles.tuning}>
          <div>
            <MoodSliders mood={chosen} onChange={changeRoom} />

            <div className={styles.reset}>
              <Button look="quiet" disabled={!isChanged(room)} onClick={() => changeRoom(found)}>
                <ArrowUturnLeftIcon aria-hidden="true" />

                {text('reset')}
              </Button>
            </div>
          </div>

          <MoodMap mood={chosen} arrives />
        </div>

        <Button
          look="primary"
          isWide
          disabled={isWaiting}
          onClick={() => startPlan({ ...chosen, summary, tags })}
        >
          <MusicalNoteIcon aria-hidden="true" />

          {text('plan')}
        </Button>

        {origin === 'new photo' && <p className={styles.note}>{text('removed')}</p>}
      </div>
    </Card>
  )
}
