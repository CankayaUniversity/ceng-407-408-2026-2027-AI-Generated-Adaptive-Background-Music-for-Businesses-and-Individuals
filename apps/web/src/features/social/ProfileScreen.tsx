'use client';

import {useState} from 'react';
import NextLink from 'next/link';
import {useSearchParams} from 'next/navigation';
import {Avatar} from '@astryxdesign/core/Avatar';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Tab, TabList} from '@astryxdesign/core/TabList';
import {Text} from '@astryxdesign/core/Text';
import {Token} from '@astryxdesign/core/Token';
import {message, social} from './api';
import {FollowButton, PeopleList, PlaylistGrid, Section, SongList} from './lists';
import {Page} from './Page';
import {useResource} from './useResource';

export function ProfileScreen() {
  const username = useSearchParams().get('name') ?? '';
  const page = useResource(() => social.profile(username), username);
  const [tab, setTab] = useState('songs');
  const [error, setError] = useState<string | null>(null);
  const data = page.data;

  if (!data) {
    return <Page title="Profile" error={page.error} isLoading />;
  }
  const {person} = data;

  return (
    <Page title={person.name} subtitle={`@${person.username}`} error={error}>
      <Card padding={6}>
        <HStack gap={5} vAlign="start" wrap="wrap">
          <Avatar name={person.name} size="lg" tooltip={false} />
          <StackItem size="fill">
            <VStack gap={3}>
              <Text type="supporting">
                {person.kind === 'business' ? person.venueType || 'Business' : 'Listener'}
                {person.city ? ` · ${person.city}` : ''}
                {person.isSample ? ' · sample account' : ''}
              </Text>
              {person.bio && <Text>{person.bio}</Text>}
              <HStack gap={2} wrap="wrap">
                {person.genres.map(g => (
                  <Token key={g} label={g} />
                ))}
              </HStack>
              <Text weight="semibold">
                {person.followers} followers · {person.following} following
              </Text>
              <HStack gap={2} wrap="wrap">
                {person.isMe ? (
                  <Button label="Edit profile" variant="secondary" href="/profile/edit" as={NextLink} />
                ) : (
                  <>
                    <FollowButton key={String(person.isFollowing)} person={person} onChange={page.reload} />
                    <Button
                      label={person.isBlocked ? 'Unblock' : 'Block'}
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        try {
                          await social.block(person.username, !person.isBlocked);
                          page.reload();
                        } catch (e) {
                          setError(message(e));
                        }
                      }}
                    />
                    <Button
                      label="Report"
                      size="sm"
                      variant="ghost"
                      href={`/report?type=user&id=${person.username}&title=${encodeURIComponent(person.name)}`}
                      as={NextLink}
                    />
                  </>
                )}
              </HStack>
            </VStack>
          </StackItem>
        </HStack>
      </Card>
      {data.isHidden ? (
        <Section title="Nothing to show" isEmpty empty={person.isBlocked ? 'You blocked this profile.' : 'This profile is private. Follow it to see more.'}>
          {null}
        </Section>
      ) : (
        <VStack gap={4}>
          <HStack>
            <TabList value={tab} onChange={setTab}>
              <Tab value="songs" label={`Songs (${data.tracks.length})`} />
              <Tab value="playlists" label={`Playlists (${data.playlists.length})`} />
              <Tab value="followers" label={`Followers (${data.followers.length})`} />
              <Tab value="following" label={`Following (${data.following.length})`} />
            </TabList>
          </HStack>
          {tab === 'songs' && (
            <Section title="Songs" isEmpty={data.tracks.length === 0} empty="No public songs yet.">
              <SongList songs={data.tracks} />
            </Section>
          )}
          {tab === 'playlists' && (
            <Section title="Playlists" isEmpty={data.playlists.length === 0} empty="No public playlists yet.">
              <PlaylistGrid playlists={data.playlists} />
            </Section>
          )}
          {(tab === 'followers' || tab === 'following') && (
            <Section
              title={tab === 'followers' ? 'Followers' : 'Following'}
              isEmpty={data[tab].length === 0}
              empty="Nobody here yet.">
              <PeopleList key={tab} people={data[tab]} />
            </Section>
          )}
        </VStack>
      )}
    </Page>
  );
}
