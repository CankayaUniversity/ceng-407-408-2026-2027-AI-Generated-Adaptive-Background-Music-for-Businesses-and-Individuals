import { useTranslations } from 'next-intl'

import { copyText } from '@/lib/share'

import { useMessages } from './use-messages'

export function useCopyLink() {
  const text = useTranslations('shared')
  const { showMessage } = useMessages()

  return async (url: string, onCopied: () => void) => {
    const result = await copyText(url)

    showMessage(text(result === 'copied' ? 'linkCopied' : 'linkNotCopied'))

    if (result === 'copied') {
      onCopied()
    }
  }
}
