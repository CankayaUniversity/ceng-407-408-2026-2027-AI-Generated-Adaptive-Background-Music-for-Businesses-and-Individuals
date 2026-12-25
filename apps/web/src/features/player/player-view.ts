export const viewTabs = ['now', 'queue'] as const

export type ViewTab = (typeof viewTabs)[number]

export type PlayerView = { place: 'bar' | 'panel' | 'full'; tab: ViewTab }
