'use client';

import {useEffect, useState} from 'react';
import {TextInput} from '@astryxdesign/core/TextInput';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {MagnifyingGlassIcon} from '@heroicons/react/24/outline';
import {social} from './api';
import {PeopleList, PlaylistGrid, Section, SongList} from './lists';
import {Page} from './Page';
import {useResource} from './useResource';

export function SearchScreen() {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  // Wait until the typing pauses before asking the server.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);
  const results = useResource(() => social.search(query), query);
  const data = results.data;
  const found = data && data.tracks.length + data.playlists.length + data.people.length;

  return (
    <Page title="Search" subtitle="Songs, playlists and people." error={results.error}>
      <TextInput
        label="Search"
        isLabelHidden
        type="search"
        startIcon={MagnifyingGlassIcon}
        placeholder="Try “jazz”, “coffee” or a name"
        value={text}
        onChange={setText}
        hasAutoFocus
        hasClear
      />
      {query && data && found === 0 && (
        <EmptyState title={`Nothing found for “${query}”`} description="Check the spelling or try another word." />
      )}
      {data && data.tracks.length > 0 && (
        <Section title="Songs">
          <SongList songs={data.tracks} />
        </Section>
      )}
      {data && data.playlists.length > 0 && (
        <Section title="Playlists">
          <PlaylistGrid playlists={data.playlists} />
        </Section>
      )}
      {data && data.people.length > 0 && (
        <Section title="People">
          <PeopleList people={data.people} />
        </Section>
      )}
    </Page>
  );
}
