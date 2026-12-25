import { SparklesIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { TextArea } from '@/components/text-area'
import { longestRoomText } from '@/lib/limits'

import styles from './words-form.module.css'

type WordsFormProps = {
  words: string
  isWaiting: boolean
  onChange: (words: string) => void
  onSend: (words: string) => void
}

export function WordsForm({ words, isWaiting, onChange, onSend }: WordsFormProps) {
  const text = useTranslations('mood')
  const shared = useTranslations('shared')
  const wanted = words.trim()

  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault()
        onSend(wanted)
      }}
    >
      <TextArea
        label={text('describe')}
        example={text('describeExample')}
        longest={longestRoomText}
        value={words}
        onChange={onChange}
      />

      <Button type="submit" look="primary" isWide disabled={wanted === '' || isWaiting}>
        <SparklesIcon aria-hidden="true" />

        {shared('analyzeMood')}
      </Button>
    </form>
  )
}
