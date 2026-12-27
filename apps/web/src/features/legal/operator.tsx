import { getTranslations } from 'next-intl/server'

import { readSiteInformation } from '@/lib/api/site-information'

import { Facts } from './facts'

export async function Operator({ role }: { role: 'name' | 'site' }) {
  const text = await getTranslations('legal.operator')
  const { operator, contact_email: email } = await readSiteInformation()

  const contact = email ? <a href={`mailto:${email}`}>{email}</a> : text('unavailable')

  return (
    <Facts
      facts={[
        { name: text(role), value: operator || text('missing') },
        { name: text('contact'), value: contact },
      ]}
    />
  )
}
