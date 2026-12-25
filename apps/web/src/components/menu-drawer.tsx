import Link from 'next/link'
import { useState } from 'react'

import { Drawer } from './drawer'
import styles from './entries.module.css'
import type { MenuEntry, MenuProps } from './menu-entry'

type DrawerEntryProps = {
  entry: MenuEntry
  onClose: () => void
}

function DrawerEntry({ entry, onClose }: DrawerEntryProps) {
  const { label, Icon } = entry

  const content = (
    <>
      {Icon && <Icon aria-hidden="true" />}

      {label}
    </>
  )

  if ('href' in entry) {
    return (
      <Link className={styles.entry} href={entry.href} onClick={onClose}>
        {content}
      </Link>
    )
  }

  if ('file' in entry) {
    return (
      <a className={styles.entry} href={entry.file} download onClick={onClose}>
        {content}
      </a>
    )
  }

  return (
    <button
      type="button"
      className={entry.isDangerous ? styles.danger : styles.entry}
      disabled={entry.isDisabled}
      onClick={() => {
        onClose()
        entry.onSelect()
      }}
    >
      {content}
    </button>
  )
}

export function MenuDrawer({ label, trigger, entries }: MenuProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Drawer title={label} trigger={trigger} isOpen={isOpen} onOpenChange={setIsOpen}>
      <div className={styles.drawerEntries}>
        {entries.map((entry) => (
          <DrawerEntry key={entry.label} entry={entry} onClose={() => setIsOpen(false)} />
        ))}
      </div>
    </Drawer>
  )
}
