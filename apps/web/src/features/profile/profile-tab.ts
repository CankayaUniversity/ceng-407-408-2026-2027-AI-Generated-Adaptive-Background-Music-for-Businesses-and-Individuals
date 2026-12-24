export const profileTabs = ['songs', 'playlists', 'followers', 'following'] as const

export type ProfileTab = (typeof profileTabs)[number]
