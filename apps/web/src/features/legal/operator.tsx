import { getTranslations } from 'next-intl/server'

import { readSiteInformation } from '@/lib/api/site-information'

import { Facts } from './facts'

export async function Operator() {
  const text = await getTranslations('legal.operator')
  const { operator, contact_email: email } = await readSiteInformation()

  const missing = text('missing')

  return (
    <Facts
      facts={[
        { name: text('name'), value: operator || missing },
        { name: text('contact'), value: email ? <a href={`mailto:${email}`}>{email}</a> : missing },
      ]}
    />
  )
}
