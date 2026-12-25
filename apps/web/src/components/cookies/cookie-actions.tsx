import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { saveCookiePreferences } from '@/lib/cookie-preferences'
import { chooseAll, type CookieChoices } from '@/lib/cookie-record'

import { Button } from '../button'
import { ProblemText } from '../problem-text'

import styles from './cookie-actions.module.css'

type CookieActionsProps =
  { onCustomize: () => void } | { choices: CookieChoices; onSaved: () => void }

export function CookieActions(props: CookieActionsProps) {
  const text = useTranslations('cookies')
  const [failed, setFailed] = useState(false)

  function save(choices: CookieChoices) {
    if (!saveCookiePreferences(choices)) {
      setFailed(true)

      return
    }

    if ('onSaved' in props) {
      props.onSaved()
    }
  }

  return (
    <div className={styles.group}>
      {failed && <ProblemText>{text('failed')}</ProblemText>}

      <div className={styles.actions}>
        <Button look="primary" onClick={() => save(chooseAll(true))}>
          {text('accept')}
        </Button>

        <Button look="primary" onClick={() => save(chooseAll(false))}>
          {text('reject')}
        </Button>

        {'onCustomize' in props ? (
          <Button look="primary" aria-haspopup="dialog" onClick={props.onCustomize}>
            {text('customize')}
          </Button>
        ) : (
          <Button look="primary" onClick={() => save(props.choices)}>
            {text('save')}
          </Button>
        )}
      </div>
    </div>
  )
}
