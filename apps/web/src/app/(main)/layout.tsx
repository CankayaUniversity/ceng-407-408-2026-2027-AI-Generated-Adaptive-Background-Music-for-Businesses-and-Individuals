import { PageFrame } from '@/components/page-frame'
import { Providers } from '@/components/providers'
import { BarColor } from '@/components/theme/bar-color'
import { Windows } from '@/components/windows/windows'
import { SideLibrary } from '@/features/library/side-library'
import { AutomaticCamera } from '@/features/moods/automatic-camera'
import { AppBar } from '@/features/navigation/app-bar'
import { PhoneTabs } from '@/features/navigation/phone-tabs'
import { Sidebar } from '@/features/navigation/sidebar'
import { NewsButton } from '@/features/notifications/news-button'
import { Player } from '@/features/player/player'
import { NewPlaylistIcon } from '@/features/playlists/new-playlist-icon'
import { SearchBox } from '@/features/search/search-box'
import { SongNews } from '@/features/songs/song-news'
import { readMe } from '@/lib/session/me'
import { SessionProvider } from '@/lib/session/session-provider'

export default async function MainLayout({ children }: LayoutProps<'/'>) {
  return (
    <Providers>
      <BarColor area="main" />

      <SessionProvider me={await readMe()}>
        <PageFrame
          top={<AppBar search={<SearchBox />} news={<NewsButton />} />}
          menu={
            <Sidebar>
              <SideLibrary newPlaylist={<NewPlaylistIcon />} />
            </Sidebar>
          }
          phoneTabs={<PhoneTabs />}
          player={
            <>
              <Player />

              <AutomaticCamera />
            </>
          }
        >
          {children}
        </PageFrame>

        <SongNews />

        <Windows />
      </SessionProvider>
    </Providers>
  )
}
