'use client';

import {useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/Layout';
import {social} from './api';
import {PeopleList, PlaylistGrid, Section, SongList} from './lists';
import {Page} from './Page';
import {useResource} from './useResource';

export function ExploreScreen() {
  const [genre, setGenre] = useState('');
  const explore = useResource(() => social.explore(genre), genre);
  const data = explore.data;

  return (
    <Page title="Explore" subtitle="Popular songs, playlists and profiles." error={explore.error} isLoading={!data}>
      {data && (
        <>
          <HStack gap={2} wrap="wrap">
            {['', ...data.genres].map(g => (
              <Button
                key={g || 'all'}
                label={g || 'All'}
                size="sm"
                variant={g === genre ? 'primary' : 'secondary'}
                onClick={() => setGenre(g)}
              />
            ))}
          </HStack>
          <Section title={genre ? `Popular in ${genre}` : 'Popular songs'} isEmpty={data.tracks.length === 0} empty="No songs yet.">
            <SongList songs={data.tracks} />
          </Section>
          <Section title="Playlists" isEmpty={data.playlists.length === 0} empty="No playlists yet.">
            <PlaylistGrid playlists={data.playlists} />
          </Section>
          <Section title="Profiles to follow" isEmpty={data.people.length === 0} empty="You follow everyone already.">
            <PeopleList people={data.people} onChange={explore.reload} />
          </Section>
        </>
      )}
    </Page>
  );
}
