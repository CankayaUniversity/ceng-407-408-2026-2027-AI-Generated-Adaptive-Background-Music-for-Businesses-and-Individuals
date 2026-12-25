import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { ChooseAudience } from './choose-audience'
import { ShareLink } from './share-link'
import { isPrivate, type Thing } from './thing'

export function Share({ thing }: { thing: Thing }) {
  const text = useTranslations('windows.share')
  const [isOpened, setIsOpened] = useState(false)

  return isPrivate(thing) && !isOpened ? (
    <ChooseAudience
      thing={thing}
      audiences={['unlisted', 'public']}
      action={text('next')}
      onChanged={() => setIsOpened(true)}
    >
      <p>{text('private')}</p>
    </ChooseAudience>
  ) : (
    <ShareLink thing={thing} />
  )
}
