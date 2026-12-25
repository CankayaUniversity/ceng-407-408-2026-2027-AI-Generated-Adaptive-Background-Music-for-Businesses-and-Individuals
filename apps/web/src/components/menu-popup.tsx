import { Menu as Parts } from '@base-ui/react/menu'
import Link from 'next/link'

import styles from './entries.module.css'
import type { MenuEntry, MenuProps } from './menu-entry'
import popup from './popup.module.css'

function PopupEntry({ entry }: { entry: MenuEntry }) {
  const { label, Icon } = entry

  const content = (
    <>
      {Icon && <Icon aria-hidden="true" />}

      {label}
    </>
  )

  if ('href' in entry) {
    return (
      <Parts.LinkItem className={styles.entry} closeOnClick render={<Link href={entry.href} />}>
        {content}
      </Parts.LinkItem>
    )
  }

  if ('file' in entry) {
    return (
      <Parts.LinkItem className={styles.entry} closeOnClick href={entry.file} download>
        {content}
      </Parts.LinkItem>
    )
  }

  return (
    <Parts.Item
      className={entry.isDangerous ? styles.danger : styles.entry}
      disabled={entry.isDisabled}
      onClick={entry.onSelect}
    >
      {content}
    </Parts.Item>
  )
}

export function MenuPopup({ label, trigger, entries }: MenuProps) {
  return (
    <Parts.Root>
      <Parts.Trigger render={trigger} />

      <Parts.Portal>
        <Parts.Positioner className={popup.layer} align="end" sideOffset={6} collisionPadding={12}>
          <Parts.Popup className={styles.entries} aria-label={label}>
            {entries.map((entry) => (
              <PopupEntry key={entry.label} entry={entry} />
            ))}
          </Parts.Popup>
        </Parts.Positioner>
      </Parts.Portal>
    </Parts.Root>
  )
}
