import { ClockIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Card } from '@/components/card'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { LoadingRows } from '@/components/loading-rows'
import { MoreButton } from '@/components/more-button'
import { QueryContent } from '@/components/query-content'
import { Rows } from '@/components/rows'
import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import { joinPages, pageByPage } from '@/lib/api/pages'

import styles from './earlier-moods.module.css'
import { MoodRow } from './mood-row'
import { chooseRoom } from './room-store'

export function EarlierMoods({ onUse }: { onUse: () => void }) {
  const text = useTranslations('mood.earlier')
  const { showProblem } = useMessages()
  const [unwantedId, setUnwantedId] = useState<string | null>(null)
  const moods = api.useInfiniteQuery('get', '/api/moods', {}, pageByPage)

  const deletion = api.useMutation('delete', '/api/moods/{mood_id}', {
    onError: showProblem,
    onSettled: () => setUnwantedId(null),
  })

  return (
    <Card title={text('title')} icon={<ClockIcon aria-hidden="true" />}>
      <QueryContent query={moods} loading={<LoadingRows />}>
        {(pages) => {
          const found = joinPages(pages)

          return found.length === 0 ? (
            <p>{text('empty')}</p>
          ) : (
            <div className={styles.moods}>
              <Rows label={text('title')}>
                {found.map((mood) => (
                  <MoodRow
                    key={mood.id}
                    mood={mood}
                    onUse={() => {
                      chooseRoom(mood)
                      onUse()
                    }}
                    onDelete={() => setUnwantedId(mood.id)}
                  />
                ))}
              </Rows>

              <MoreButton query={moods} />
            </div>
          )
        }}
      </QueryContent>

      <ConfirmDialog
        title={text('question')}
        description={text('warning')}
        action={text('delete')}
        isDangerous
        isWaiting={deletion.isPending}
        isOpen={unwantedId !== null}
        onOpenChange={() => setUnwantedId(null)}
        onConfirm={() =>
          unwantedId !== null && deletion.mutate({ params: { path: { mood_id: unwantedId } } })
        }
      />
    </Card>
  )
}
