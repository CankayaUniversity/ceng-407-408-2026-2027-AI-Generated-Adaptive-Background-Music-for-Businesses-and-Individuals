'use client';

import {useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {HStack, VStack} from '@astryxdesign/core/Layout';
import {Tab, TabList} from '@astryxdesign/core/TabList';
import {usePlayer} from '../player/PlayerProvider';
import {social} from './api';
import {PlaylistGrid, Section, SongList} from './lists';
import {Page} from './Page';
import {PlaylistForm} from './PlaylistForm';
import {useResource} from './useResource';

export function LibraryScreen() {
  const {tracks} = usePlayer();
  const library = useResource(social.library, String(tracks.length));
  const [tab, setTab] = useState('playlists');
  const [isCreating, setIsCreating] = useState(false);
  const data = library.data;

  return (
    <Page
      title="Library"
      subtitle="Your playlists, likes and songs."
      error={library.error}
      isLoading={!data}
      actions={<Button label="New playlist" variant="primary" onClick={() => setIsCreating(true)} />}>
      {data && (
        <VStack gap={5}>
          {isCreating && (
            <Section title="New playlist">
              <PlaylistForm
                submitLabel="Create"
                onCancel={() => setIsCreating(false)}
                onSubmit={async values => {
                  await social.createPlaylist(values);
                  setIsCreating(false);
                  setTab('playlists');
                  library.reload();
                }}
              />
            </Section>
          )}
          <HStack>
            <TabList value={tab} onChange={setTab}>
              <Tab value="playlists" label={`Playlists (${data.playlists.length})`} />
              <Tab value="liked" label={`Liked (${data.liked.length})`} />
              <Tab value="mine" label={`My songs (${data.mine.length})`} />
            </TabList>
          </HStack>
          {tab === 'playlists' && (
            <Section title="Playlists" isEmpty={data.playlists.length === 0} empty="Create a playlist, then add songs from their song page.">
              <PlaylistGrid playlists={data.playlists} />
            </Section>
          )}
          {tab === 'liked' && (
            <Section title="Liked songs" isEmpty={data.liked.length === 0} empty="Press the heart on a song to keep it here.">
              <SongList songs={data.liked} />
            </Section>
          )}
          {tab === 'mine' && (
            <Section title="My songs" isEmpty={data.mine.length === 0} empty="Songs you generate appear here.">
              <SongList songs={data.mine} />
            </Section>
          )}
        </VStack>
      )}
    </Page>
  );
}
