'use client';

import {useState, type ComponentType, type ReactNode, type SVGProps} from 'react';
import NextLink from 'next/link';
import {useSearchParams} from 'next/navigation';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Icon} from '@astryxdesign/core/Icon';
import {HStack, Layout, LayoutContent, VStack} from '@astryxdesign/core/Layout';
import {Tab, TabList} from '@astryxdesign/core/TabList';
import {
  EyeSlashIcon,
  MusicalNoteIcon,
  QueueListIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';
import {message, social} from './api';
import {FollowButton, PeopleList, PlaylistGrid, SongList} from './lists';
import {Page} from './Page';
import {ProfileHeader} from './ProfileHeader';
import {useResource} from './useResource';

/** A tab's content: the list, or a friendly note with an icon when there is nothing. */
function Panel({
  isEmpty,
  icon,
  title,
  description,
  actions,
  children,
}: {
  isEmpty: boolean;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card padding={isEmpty ? 8 : 5}>
      {isEmpty ? (
        <EmptyState
          icon={<Icon icon={icon} size="lg" color="accent" />}
          title={title}
          description={description}
          actions={actions}
        />
      ) : (
        children
      )}
    </Card>
  );
}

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

  const actions = person.isMe ? (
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
  );

  return (
    <Layout
      height="fill"
      contentWidth={1000}
      content={
        <LayoutContent padding={6}>
          <VStack gap={6}>
            {error && <Banner status="error" title="Something went wrong" description={error} />}
            <ProfileHeader
              person={person}
              songs={data.tracks.length}
              playlists={data.playlists.length}
              actions={actions}
            />
            {data.isHidden ? (
              <Panel
                isEmpty
                icon={EyeSlashIcon}
                title={person.isBlocked ? 'You blocked this profile' : 'This profile is private'}
                description={person.isBlocked ? undefined : 'Follow it to see more.'}>
                {null}
              </Panel>
            ) : (
              <VStack gap={4}>
                <HStack>
                  <TabList value={tab} onChange={setTab}>
                    <Tab value="songs" label="Songs" />
                    <Tab value="playlists" label="Playlists" />
                    <Tab value="followers" label="Followers" />
                    <Tab value="following" label="Following" />
                  </TabList>
                </HStack>
                {tab === 'songs' && (
                  <Panel
                    isEmpty={data.tracks.length === 0}
                    icon={MusicalNoteIcon}
                    title="No songs yet"
                    description={
                      person.isMe ? 'Generate your first song and it shows up here.' : undefined
                    }
                    actions={
                      person.isMe ? (
                        <Button label="Generate a song" variant="primary" href="/generate" as={NextLink} />
                      ) : undefined
                    }>
                    <SongList songs={data.tracks} />
                  </Panel>
                )}
                {tab === 'playlists' && (
                  <Panel
                    isEmpty={data.playlists.length === 0}
                    icon={QueueListIcon}
                    title="No playlists yet"
                    description={person.isMe ? 'Collect your favourite songs in one.' : undefined}
                    actions={
                      person.isMe ? (
                        <Button label="Go to Library" variant="primary" href="/library" as={NextLink} />
                      ) : undefined
                    }>
                    <PlaylistGrid playlists={data.playlists} />
                  </Panel>
                )}
                {(tab === 'followers' || tab === 'following') && (
                  <Panel
                    isEmpty={data[tab].length === 0}
                    icon={UserGroupIcon}
                    title={tab === 'followers' ? 'No followers yet' : 'Not following anyone yet'}
                    actions={
                      person.isMe && tab === 'following' ? (
                        <Button label="Find profiles" variant="primary" href="/explore" as={NextLink} />
                      ) : undefined
                    }>
                    <PeopleList key={tab} people={data[tab]} />
                  </Panel>
                )}
              </VStack>
            )}
          </VStack>
        </LayoutContent>
      }
    />
  );
}
