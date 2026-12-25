'use client'

import { Tabs as Parts } from '@base-ui/react/tabs'
import { motion } from 'motion/react'
import { useId, type ReactNode } from 'react'

import { move } from '@/lib/motion'

import styles from './tabs.module.css'

type Tab<Value extends string> = {
  value: Value
  label: string
  icon?: ReactNode
  content: ReactNode
}

type TabsProps<Value extends string> = {
  label: string
  tabs: Tab<Value>[]
  value: Value
  onChange: (value: Value) => void
}

export function Tabs<Value extends string>({ label, tabs, value, onChange }: TabsProps<Value>) {
  const marker = useId()

  return (
    <Parts.Root
      className={styles.tabs}
      value={value}
      onValueChange={(chosen: Value) => onChange(chosen)}
    >
      <Parts.List render={<motion.div layoutScroll />} className={styles.list} aria-label={label}>
        {tabs.map((tab) => (
          <Parts.Tab key={tab.value} className={styles.tab} value={tab.value}>
            {tab.icon}

            {tab.label}

            {tab.value === value && (
              <motion.span
                className={styles.marker}
                layoutId={marker}
                layoutDependency={value}
                transition={move}
              />
            )}
          </Parts.Tab>
        ))}
      </Parts.List>

      {tabs.map((tab) => (
        <Parts.Panel key={tab.value} className={styles.panel} value={tab.value}>
          {tab.content}
        </Parts.Panel>
      ))}
    </Parts.Root>
  )
}
