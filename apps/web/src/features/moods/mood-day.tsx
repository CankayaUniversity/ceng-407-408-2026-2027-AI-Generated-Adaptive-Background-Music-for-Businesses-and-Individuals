'use client'

import { ArrowTrendingUpIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Card } from '@/components/card'
import { ChoiceGroup } from '@/components/choice-group'
import { LoadingRows } from '@/components/loading-rows'
import { QueryContent } from '@/components/query-content'
import { Stack } from '@/components/stack'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'
import { moodAxes, type MoodAxis } from '@/lib/mood'

import { findMoodsOfDay } from './day-moods'
import { MoodChart } from './mood-chart'

export function MoodDay({ latest }: { latest: Schema<'SavedMood'> }) {
  const text = useTranslations()
  const [axis, setAxis] = useState<MoodAxis>('energy')
  const moods = api.useQuery('get', '/api/moods')

  function showDay(day: Schema<'SavedMood'>[]) {
    if (day.length < 2) {
      return <p>{text('home.oneReading')}</p>
    }

    return (
      <Stack>
        <ChoiceGroup
          label={text('home.shownAxis')}
          look="segments"
          choices={moodAxes.map((value) => ({ value, label: text(`moodAxes.${value}.label`) }))}
          value={axis}
          onChange={setAxis}
        />

        <MoodChart moods={day} axis={axis} />
      </Stack>
    )
  }

  return (
    <Card title={text('home.moodHistory')} icon={<ArrowTrendingUpIcon aria-hidden="true" />}>
      <QueryContent query={moods} loading={<LoadingRows />}>
        {({ items }) => showDay(findMoodsOfDay(items, latest))}
      </QueryContent>
    </Card>
  )
}
