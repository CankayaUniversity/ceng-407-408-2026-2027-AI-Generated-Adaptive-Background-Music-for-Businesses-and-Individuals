'use client'

import { useImperativeHandle, useState, type ReactNode } from 'react'
import { Virtuoso, type ContextProp, type ItemProps, type ListProps } from 'react-virtuoso'

import { useMovingRows } from '@/components/use-moving-rows'
import { useIsPhone } from '@/lib/use-is-phone'

import styles from './song-list.module.css'

type LongListProps<Item> = {
  label: string
  items: readonly Item[]
  findKey: (item: Item) => string
  children: (item: Item, place: number) => ReactNode
}

type Context = {
  label: string
  count: number
}

const rowsAtTheStart = 15
const hiddenHeight = 400

function Frame({ ref, style, children, context }: ListProps & ContextProp<Context>) {
  const list = useMovingRows<HTMLDivElement>()

  useImperativeHandle<HTMLDivElement | null, HTMLDivElement | null>(ref, () => list.current, [list])

  return (
    <div ref={list} role="list" style={style} aria-label={context.label}>
      {children}
    </div>
  )
}

function Row({ style, children, context, ...place }: ItemProps<unknown> & ContextProp<Context>) {
  return (
    <div
      role="listitem"
      className={styles.item}
      style={style}
      data-index={place['data-index']}
      data-item-index={place['data-item-index']}
      data-known-size={place['data-known-size']}
      aria-setsize={context.count}
      aria-posinset={place['data-index'] + 1}
    >
      {children}
    </div>
  )
}

const parts = { List: Frame, Item: Row }

export function LongList<Item>({ label, items, findKey, children }: LongListProps<Item>) {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null)
  const isPhone = useIsPhone()
  const area = frame?.closest('main')

  return (
    <div ref={setFrame} className={styles.list}>
      {area && (
        <Virtuoso<Item, Context>
          key={isPhone ? 'phone' : 'wide'}
          data={items}
          context={{ label, count: items.length }}
          components={parts}
          computeItemKey={(_, item) => findKey(item)}
          itemContent={(place, item) => children(item, place)}
          initialItemCount={Math.min(items.length, rowsAtTheStart)}
          increaseViewportBy={hiddenHeight}
          {...(isPhone ? { useWindowScroll: true } : { customScrollParent: area })}
        />
      )}
    </div>
  )
}
