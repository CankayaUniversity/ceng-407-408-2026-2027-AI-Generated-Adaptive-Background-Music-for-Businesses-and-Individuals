import { PageFrame } from '@/components/page-frame'
import { Providers } from '@/components/providers'
import { Windows } from '@/components/windows/windows'
import { AutomaticCamera } from '@/features/moods/automatic-camera'
import { PhoneBar } from '@/features/navigation/phone-bar'
import { PhoneTabs } from '@/features/navigation/phone-tabs'
import { Sidebar } from '@/features/navigation/sidebar'
import { Player } from '@/features/player/player'
import { SongNews } from '@/features/songs/song-news'
import { readMe } from '@/lib/session/me'
import { SessionProvider } from '@/lib/session/session-provider'

export default async function MainLayout({ children }: LayoutProps<'/'>) {
  return (
    <Providers>
      <SessionProvider me={await readMe()}>
        <PageFrame
          menu={<Sidebar />}
          phoneBar={<PhoneBar />}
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
