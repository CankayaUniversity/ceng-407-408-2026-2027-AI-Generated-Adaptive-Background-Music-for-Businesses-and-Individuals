import type { Route } from 'next'
import type { ComponentType, ReactElement, SVGProps } from 'react'

type EntryLook = {
  label: string
  Icon?: ComponentType<SVGProps<SVGSVGElement>>
}

type LinkEntry = EntryLook & {
  href: Route
}

type FileEntry = EntryLook & {
  file: string
}

type ActionEntry = EntryLook & {
  onSelect: () => void
  isDangerous?: boolean
  isDisabled?: boolean
}

export type MenuEntry = ActionEntry | FileEntry | LinkEntry

export type MenuProps = {
  label: string
  trigger: ReactElement
  entries: MenuEntry[]
}
