import { getTranslations } from 'next-intl/server'

import { readSiteInformation } from '@/lib/api/site-information'

import { Facts } from './facts'

export async function Companies() {
  const text = await getTranslations('legal.companies')
  const { companies } = await readSiteInformation()

  if (companies.length === 0) {
    return <p>{text('none')}</p>
  }

  return (
    <Facts facts={companies.map(({ purpose, name }) => ({ name: text(purpose), value: name }))} />
  )
}
