import { LockClosedIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { chooseAll, cookieCategories, type CookieChoices } from '@/lib/cookie-record'
import { useDraft } from '@/lib/use-draft'

import { Switch } from '../switch'

import { CookieActions } from './cookie-actions'
import { CookieLink } from './cookie-link'
import styles from './cookie-options.module.css'

type CookieOptionsProps = {
  saved: CookieChoices | null | undefined
  onSaved: () => void
}

export function CookieOptions({ saved, onSaved }: CookieOptionsProps) {
  const text = useTranslations('cookies')
  const { fields, change } = useDraft(saved, (choices) => choices ?? chooseAll(false))

  return (
    <>
      <div className={styles.necessary}>
        <LockClosedIcon aria-hidden="true" />

        <div>
          <strong>{text('necessary')}</strong>

          <p>{text('required')}</p>
        </div>
      </div>

      {cookieCategories.map((category) => (
        <Switch
          key={category}
          label={text(`${category}.name`)}
          description={text(`${category}.description`)}
          isOn={fields[category]}
          onChange={(isOn) => change({ [category]: isOn })}
        />
      ))}

      <p className={styles.note}>
        {text('withdraw') + ' '}

        <CookieLink />
      </p>

      <CookieActions choices={fields} onSaved={onSaved} />
    </>
  )
}
