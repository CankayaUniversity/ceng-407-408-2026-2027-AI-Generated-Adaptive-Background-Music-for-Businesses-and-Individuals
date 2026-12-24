import { XMarkIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { IconButton } from './icon-button'
import type { ViewTab } from './player-view'
import styles from './side-panel.module.css'
import { ViewContent } from './view-content'

type SidePanelProps = {
  tab: ViewTab
  onSelect: (tab: ViewTab) => void
  onClose: () => void
}

export function SidePanel({ tab, onSelect, onClose }: SidePanelProps) {
  const text = useTranslations('player')

  return (
    <aside className={styles.panel} aria-label={text('panel')}>
      <IconButton label={text('close')} Icon={XMarkIcon} onClick={onClose} />

      <ViewContent tab={tab} onSelect={onSelect} />
    </aside>
  )
}
