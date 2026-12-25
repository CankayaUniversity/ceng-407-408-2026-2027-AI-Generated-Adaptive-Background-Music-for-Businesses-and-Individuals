import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { ConfirmDialog } from '@/components/confirm-dialog'

export function ClearHistory({ onClear }: { onClear: () => void }) {
  const text = useTranslations('history')
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button look="quiet" onClick={() => setIsOpen(true)}>
        {text('clear')}
      </Button>

      <ConfirmDialog
        title={text('clearTitle')}
        description={text('clearDescription')}
        action={text('clear')}
        isDangerous
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        onConfirm={() => {
          setIsOpen(false)
          onClear()
        }}
      />
    </>
  )
}
