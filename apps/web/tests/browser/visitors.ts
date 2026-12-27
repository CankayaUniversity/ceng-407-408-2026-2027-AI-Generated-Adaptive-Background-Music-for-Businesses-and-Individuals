import { guest, stateOf } from './people'

export const songs = {
  public: '/song/3c0e5cf3-faec-557e-8371-34b967bad6f1',
  long: '/song/80bb98cb-7279-5d35-bae5-4ed5d9459b41',
  privateOfKule: '/song/270a7085-f9b6-5989-86e6-f36d6a5e32da',
}

export const playlists = {
  public: '/playlist/6ee35fa3-dee6-5998-939e-9cd3b0950650',
  long: '/playlist/e1cb2203-87a0-5265-a68d-0174996a9d46',
  emptyOfKule: '/playlist/f198e3f4-dfa2-5b23-9186-fe27bc5ceb11',
}

export const adminArea = '/door0for0samples'

const longestProfile = '/profile/karadeniz_universitesi_spor_01'

export const visitors = [
  {
    name: 'a guest',
    isUser: true,
    storageState: guest,
    pages: [
      '/',
      '/terms',
      '/privacy',
      '/cookies',
      '/copyright',
      '/imprint',
      '/login',
      '/sign-up',
      '/forgot-password',
      '/reset-password',
      '/help',
      '/profile/kule',
      songs.public,
      playlists.public,
      '/song/00000000-0000-4000-8000-000000000000',
      '/playlist/00000000-0000-4000-8000-000000000000',
      '/not-a-page',
    ],
  },
  {
    name: 'a signed-in person',
    isUser: true,
    storageState: stateOf('kule'),
    pages: [
      '/home',
      '/explore',
      '/library',
      '/library?view=liked',
      '/library?view=mine',
      '/history',
      '/notifications',
      '/create',
      '/mood',
      '/help',
      '/profile/kule',
      '/profile/kule?tab=followers',
      longestProfile,
      '/settings',
      '/settings/profile',
      songs.long,
      songs.privateOfKule,
      playlists.public,
      playlists.long,
      playlists.emptyOfKule,
    ],
  },
  {
    name: 'a new person',
    isUser: true,
    storageState: stateOf('yeni_mekan'),
    pages: ['/onboarding'],
  },
  {
    name: 'a moderator',
    isUser: false,
    storageState: stateOf('mert'),
    pages: [`${adminArea}/reports`],
  },
  {
    name: 'an admin',
    isUser: false,
    storageState: stateOf('ada'),
    pages: [
      adminArea,
      `${adminArea}/services`,
      `${adminArea}/budget`,
      `${adminArea}/site`,
      `${adminArea}/people`,
      `${adminArea}/reports`,
      `${adminArea}/work`,
      `${adminArea}/log`,
    ],
  },
]
