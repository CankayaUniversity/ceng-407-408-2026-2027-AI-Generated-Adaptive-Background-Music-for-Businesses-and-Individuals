import { Accessibility, Feedback, StyleInjector, type DragDropManagerInput } from '@dnd-kit/dom'
import type { DragEndEvent, DragOverEvent, DragStartEvent } from '@dnd-kit/react'
import { isSortable } from '@dnd-kit/react/sortable'
import { useReducedMotion } from 'motion/react'
import { useTranslations } from 'next-intl'
import { useMemo } from 'react'

import { useNonce } from '@/components/nonce'

type Plugins = Extract<DragDropManagerInput['plugins'], (...values: never[]) => unknown>

function findTitle({ source }: DragStartEvent['operation']): string {
  const title: unknown = source?.data.title

  return typeof title === 'string' ? title : ''
}

export function useDragParts(): { plugins: Plugins } {
  const text = useTranslations('move')
  const nonce = useNonce()
  const isCalm = useReducedMotion()

  return useMemo(() => {
    const describe = (name: 'moved' | 'placed', { operation }: DragOverEvent | DragEndEvent) =>
      isSortable(operation.source) && isSortable(operation.target)
        ? text(name, {
            title: findTitle(operation),
            place: operation.target.index + 1,
          })
        : undefined

    const announcements = {
      dragstart: ({ operation }: DragStartEvent) => text('taken', { title: findTitle(operation) }),
      dragover: (event: DragOverEvent) => describe('moved', event),
      dragend: (event: DragEndEvent) =>
        event.canceled
          ? text('canceled', { title: findTitle(event.operation) })
          : describe('placed', event),
    }

    const speech = Accessibility.configure({
      announcements,
      screenReaderInstructions: { draggable: text('help') },
    })

    return {
      plugins: (usual) => [
        ...usual,
        speech,
        StyleInjector.configure({ nonce }),
        ...(isCalm ? [Feedback.configure({ dropAnimation: null })] : []),
      ],
    }
  }, [text, nonce, isCalm])
}
