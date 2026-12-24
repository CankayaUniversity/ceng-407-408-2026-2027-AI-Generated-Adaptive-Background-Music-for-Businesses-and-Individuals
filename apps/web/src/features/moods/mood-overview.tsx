'use client'

import { ArrowTrendingUpIcon, SparklesIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Card } from '@/components/card'
import { ChoiceGroup } from '@/components/choice-group'
import { moodAxes, type MoodAxis } from '@/lib/mood'

import { MoodBars } from './mood-bars'
import { MoodChart } from './mood-chart'
import { MoodMap } from './mood-map'
import styles from './mood-overview.module.css'
import { latestMood } from './sample-moods'

export function MoodOverview() {
  const text = useTranslations()
  const [axis, setAxis] = useState<MoodAxis>('energy')

  return (
    <div className={styles.overview}>
      <Card
        title={text('home.currentMood')}
        icon={<SparklesIcon aria-hidden="true" />}
        description={text('home.sampleChart')}
      >
        <div className={styles.current}>
          <MoodBars mood={latestMood} />

          <MoodMap mood={latestMood} />
        </div>
      </Card>

      <Card
        title={text('home.moodHistory')}
        icon={<ArrowTrendingUpIcon aria-hidden="true" />}
        description={text('home.sampleDay')}
      >
        <ChoiceGroup
          label={text('home.shownAxis')}
          look="segments"
          choices={moodAxes.map((value) => ({ value, label: text(`moodAxes.${value}.label`) }))}
          value={axis}
          onChange={setAxis}
        />

        <MoodChart axis={axis} />
      </Card>
    </div>
  )
}
