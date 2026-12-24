export const viewTabs = ['now', 'queue', 'lyrics'] as const

export type ViewTab = (typeof viewTabs)[number]

export type PlayerView = { kind: 'bar' } | { kind: 'panel' | 'full'; tab: ViewTab }
