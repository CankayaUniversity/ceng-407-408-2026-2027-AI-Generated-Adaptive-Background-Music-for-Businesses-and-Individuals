'use client';

import {useState, type ReactNode} from 'react';
import NextLink from 'next/link';
import {Avatar} from '@astryxdesign/core/Avatar';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {HStack, VStack} from '@astryxdesign/core/Layout';
import {Link} from '@astryxdesign/core/Link';
import {List, ListItem} from '@astryxdesign/core/List';
import {Text} from '@astryxdesign/core/Text';
import {CheckIcon, QueueListIcon, UserPlusIcon} from '@heroicons/react/24/outline';
import {PauseIcon, PlayIcon} from '@heroicons/react/24/solid';
import {FavoriteIcon} from '../player/FavoriteIcon';
import {MoodArt} from '../mood/MoodArt';
import {usePlayer} from '../player/PlayerProvider';
import {formatDuration} from '../player/types';
import {message, social, toTrack, type Person, type Playlist, type Song} from './api';

/** A titled card; shows `empty` instead of an empty list. */
export function Section({
  title,
  action,
  isEmpty = false,
  empty,
  children,
}: {
  title: string;
  action?: ReactNode;
  isEmpty?: boolean;
  empty?: string;
  children: ReactNode;
}) {
  return (
    <Card padding={5}>
      <VStack gap={3}>
        <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap">
          <Heading level={3}>{title}</Heading>
          {action}
        </HStack>
        {isEmpty ? <Text color="secondary">{empty}</Text> : children}
      </VStack>
    </Card>
  );
}

/** Songs with play and like; playing one queues the rest of this list after it. */
export function SongList({
  songs,
  note,
  extra,
}: {
  songs: Song[];
  /** Replaces the second line, e.g. when a song was played. */
  note?: (song: Song, index: number) => string;
  extra?: (song: Song) => ReactNode;
}) {
  const player = usePlayer();
  const [error, setError] = useState<string | null>(null);
  const queue = songs.map(toTrack);

  const toggleLike = async (song: Song, on: boolean) => {
    try {
      await player.setLike(song.id, on);
    } catch (e) {
      setError(message(e));
    }
  };

  return (
    <VStack gap={2}>
      {error && <Text color="secondary">{error}</Text>}
      <List hasDividers edge="flush">
        {songs.map((song, i) => {
          const isLiked = player.likes[song.id] ?? song.isLiked;
          const isPlaying = player.isPlaying && player.current?.id === song.id;
          return (
            <ListItem
              key={`${song.id}-${i}`}
              itemKey={`${song.id}-${i}`}
              startContent={<MoodArt mood={queue[i].mood} size={48} />}
              label={
                <Link href={`/track?id=${song.id}`} as={NextLink}>
                  {song.title}
                </Link>
              }
              description={
                note?.(song, i) ??
                `${song.owner.name} · ${formatDuration(song.durationSec)}${song.genre ? ` · ${song.genre}` : ''}`
              }
              endContent={
                <HStack gap={1}>
                  {extra?.(song)}
                  <IconButton
                    label={`Add ${song.title} to the queue`}
                    tooltip="Add to queue"
                    variant="ghost"
                    icon={<Icon icon={QueueListIcon} />}
                    onClick={() => player.addToQueue(queue[i])}
                  />
                  <IconButton
                    label={isLiked ? `Remove ${song.title} from likes` : `Like ${song.title}`}
                    variant="ghost"
                    icon={<FavoriteIcon isFavorite={isLiked} />}
                    onClick={() => toggleLike(song, !isLiked)}
                  />
                  <IconButton
                    label={isPlaying ? `Pause ${song.title}` : `Play ${song.title}`}
                    variant={isPlaying ? 'primary' : 'secondary'}
                    icon={<Icon icon={isPlaying ? PauseIcon : PlayIcon} />}
                    onClick={() => player.toggle(queue[i], queue)}
                  />
                </HStack>
              }
            />
          );
        })}
      </List>
    </VStack>
  );
}

export function PlaylistGrid({playlists}: {playlists: Playlist[]}) {
  return (
    <Grid columns={{minWidth: 200, repeat: 'fill'}} gap={3}>
      {playlists.map(p => (
        <Card key={p.id} padding={4} variant="muted">
          <VStack gap={2}>
            <MoodArt mood={p.tracks[0] ? toTrack(p.tracks[0]).mood : {valence: 0, energy: 0, texture: 0}} size={96} />
            <Link href={`/playlist?id=${p.id}`} as={NextLink}>
              {p.title}
            </Link>
            <Text type="supporting" maxLines={2}>
              {p.tracks.length} {p.tracks.length === 1 ? 'song' : 'songs'} · {p.owner.name}
              {p.isPublic ? '' : ' · private'}
            </Text>
          </VStack>
        </Card>
      ))}
    </Grid>
  );
}

export function FollowButton({person, onChange}: {person: Person; onChange?: () => void}) {
  const [isFollowing, setIsFollowing] = useState(person.isFollowing);
  const [isBusy, setIsBusy] = useState(false);
  if (person.isMe) {
    return null;
  }
  return (
    <Button
      label={isFollowing ? 'Following' : 'Follow'}
      icon={<Icon icon={isFollowing ? CheckIcon : UserPlusIcon} />}
      size="sm"
      variant={isFollowing ? 'secondary' : 'primary'}
      isLoading={isBusy}
      onClick={async () => {
        setIsBusy(true);
        try {
          await social.follow(person.username, !isFollowing);
          setIsFollowing(!isFollowing);
          onChange?.();
        } finally {
          setIsBusy(false);
        }
      }}
    />
  );
}

export function PeopleList({people, onChange}: {people: Person[]; onChange?: () => void}) {
  return (
    <List hasDividers edge="flush">
      {people.map(p => (
        <ListItem
          key={p.username}
          itemKey={p.username}
          startContent={<Avatar name={p.name} tooltip={false} />}
          label={
            <Link href={`/u?name=${p.username}`} as={NextLink}>
              {p.name}
            </Link>
          }
          description={`@${p.username}${p.city ? ` · ${p.city}` : ''}${p.isSample ? ' · sample account' : ''}`}
          endContent={<FollowButton person={p} onChange={onChange} />}
        />
      ))}
    </List>
  );
}
