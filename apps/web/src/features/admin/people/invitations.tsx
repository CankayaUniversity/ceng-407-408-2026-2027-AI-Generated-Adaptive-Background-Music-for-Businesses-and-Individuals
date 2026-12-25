import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Card } from '@/components/card'
import { EmptyState } from '@/components/empty-state'
import { LoadingRows } from '@/components/loading-rows'
import { QueryContent } from '@/components/query-content'
import { Rows } from '@/components/rows'
import { TwoColumns } from '@/components/two-columns'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

import { InvitationRecord } from './invitation-record'
import { InvitePerson } from './invite-person'
import { MadeInvitation } from './made-invitation'

export function Invitations() {
  const text = useTranslations('admin.invitations')
  const invitations = api.useQuery('get', '/api/admin/invitations')
  const [made, setMade] = useState<Schema<'MadeInvitation'> | null>(null)
  const [isShown, setIsShown] = useState(false)

  function show(invitation: Schema<'MadeInvitation'>) {
    setMade(invitation)
    setIsShown(true)
  }

  return (
    <TwoColumns>
      <Card title={text('new')} description={text('newDescription')}>
        <InvitePerson onMade={show} />
      </Card>

      <Card title={text('waiting')}>
        <QueryContent query={invitations} loading={<LoadingRows />}>
          {(open) =>
            open.length === 0 ? (
              <EmptyState
                look="quiet"
                title={text('empty')}
                description={text('emptyDescription')}
              />
            ) : (
              <Rows label={text('waiting')}>
                {open.map((invitation) => (
                  <InvitationRecord key={invitation.id} invitation={invitation} />
                ))}
              </Rows>
            )
          }
        </QueryContent>
      </Card>

      {made && (
        <MadeInvitation invitation={made} isOpen={isShown} onClose={() => setIsShown(false)} />
      )}
    </TwoColumns>
  )
}
