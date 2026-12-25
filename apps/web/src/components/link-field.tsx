import { useTranslations } from 'next-intl'

import { Field } from './field'
import styles from './link-field.module.css'

export function LinkField({ url }: { url: string }) {
  const text = useTranslations('shared')

  return (
    <Field label={text('link')}>
      {(field) => (
        <div className={styles.line}>
          <input
            {...field}
            className={styles.input}
            value={url}
            readOnly
            onFocus={(event) => event.target.select()}
          />
        </div>
      )}
    </Field>
  )
}
