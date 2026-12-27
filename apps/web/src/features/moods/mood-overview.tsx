import { SparklesIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { Tags } from '@/components/tags'
import type { Schema } from '@/lib/api/schema-type'
import { listRoomTags } from '@/lib/mood'

import { MoodBars } from './mood-bars'
import { MoodDay } from './mood-day'
import { MoodMap } from './mood-map'
import styles from './mood-overview.module.css'

export function MoodOverview({ latest }: { latest: Schema<'SavedMood'> }) {
  const text = useTranslations('home')
  const tags = listRoomTags(latest)

  return (
    <div className={styles.overview}>
      <Card
        title={text('currentMood')}
        icon={<SparklesIcon aria-hidden="true" />}
        description={latest.summary}
      >
        <div className={styles.current}>
          <MoodBars mood={latest} />

          <MoodMap mood={latest} />

          {tags.length > 0 && (
            <div className={styles.tags}>
              <Tags tags={tags} />
            </div>
          )}
        </div>
      </Card>

      <MoodDay latest={latest} />
    </div>
  )
}
