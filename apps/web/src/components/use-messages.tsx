'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { useProblemText } from '@/lib/api/use-problem-text'

import { Message, type MessageAction } from './message'

const timeToChoose = 8000

export function useMessages() {
  const text = useTranslations('shared')
  const describe = useProblemText()

  function showWithAction(message: string, { label, onSelect }: MessageAction) {
    toast.custom(
      (id) => (
        <Message
          message={message}
          action={{
            label,
            onSelect: () => {
              toast.dismiss(id)
              onSelect()
            },
          }}
        />
      ),
      { duration: timeToChoose },
    )
  }

  return {
    showMessage: (message: string) => {
      toast.custom(() => <Message message={message} />)
    },

    showChoice: showWithAction,

    showUndo: (message: string, onUndo: () => void) =>
      showWithAction(message, { label: text('undo'), onSelect: onUndo }),

    showProblem: (problem: unknown) => {
      toast.custom(() => <Message message={describe(problem)} isProblem />)
    },
  }
}
