'use client';

import {useState} from 'react';
import NextLink from 'next/link';
import {useSearchParams} from 'next/navigation';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Icon} from '@astryxdesign/core/Icon';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Link} from '@astryxdesign/core/Link';
import {Switch} from '@astryxdesign/core/Switch';
import {Text} from '@astryxdesign/core/Text';
import {Token} from '@astryxdesign/core/Token';
import {QueueListIcon} from '@heroicons/react/24/outline';
import {PauseIcon, PlayIcon} from '@heroicons/react/24/solid';
import {describeValue} from '../mood/axisMeaning';
import {MoodArt} from '../mood/MoodArt';
import {FavoriteIcon} from '../player/FavoriteIcon';
import {usePlayer} from '../player/PlayerProvider';
import {formatDuration} from '../player/types';
import {message, social, toTrack} from './api';
import {Section, SongList} from './lists';
import {Page} from './Page';
import {useResource} from './useResource';

export function TrackScreen() {
  const id = useSearchParams().get('id') ?? '';
  const page = useResource(() => social.track(id), id);
  const player = usePlayer();
  const [isSharing, setIsSharing] = useState(false);
  const data = page.data;
  const [likeError, setLikeError] = useState<string | null>(null);

  if (!data) {
    return <Page title="Song" error={page.error} isLoading />;
  }
  const {track} = data;
  const playable = toTrack(track);
  const isPlaying = player.isPlaying && player.current?.id === track.id;

  const isLiked = player.likes[track.id] ?? track.isLiked;

  const change = async (action: Promise<unknown>) => {
    await action;
    page.reload();
  };

  return (
    <Page title={track.title} subtitle={`${formatDuration(track.durationSec)}${track.genre ? ` · ${track.genre}` : ''}`}>
      <Card padding={6}>
        <HStack gap={5} vAlign="center" wrap="wrap">
          <MoodArt mood={playable.mood} size={160} />
          <StackItem size="fill">
            <VStack gap={3}>
              <Link href={`/u?name=${track.owner.username}`} as={NextLink}>
                {track.owner.name}
              </Link>
              <Text type="supporting">
                {track.plays} plays · {track.likes} likes
              </Text>
              {track.mood && (
                <HStack gap={2} wrap="wrap">
                  {(['valence', 'energy', 'texture'] as const).map(axis => (
                    <Token key={axis} label={describeValue(axis, track.mood![axis])} color="blue" />
                  ))}
                </HStack>
              )}
              <HStack gap={2} wrap="wrap">
                <Button
                  label={isPlaying ? 'Pause' : 'Play'}
                  variant="primary"
                  icon={<Icon icon={isPlaying ? PauseIcon : PlayIcon} />}
                  onClick={() => player.toggle(playable, [playable, ...data.more.map(toTrack)])}
                />
                <Button
                  label={isLiked ? 'Liked' : 'Like'}
                  variant="secondary"
                  icon={<FavoriteIcon isFavorite={isLiked} />}
                  onClick={() => {
                    setLikeError(null);
                    change(player.setLike(track.id, !isLiked)).catch(e => setLikeError(message(e)));
                  }}
                />
                <Button
                  label="Add to queue"
                  variant="secondary"
                  icon={<Icon icon={QueueListIcon} />}
                  onClick={() => player.addToQueue(playable)}
                />
                <Button label="Share" variant="ghost" onClick={() => setIsSharing(s => !s)} />
                {!track.isMine && (
                  <Button label="Report" variant="ghost" href={`/report?type=track&id=${track.id}&title=${encodeURIComponent(track.title)}`} as={NextLink} />
                )}
              </HStack>
              {likeError && <Text type="supporting">{likeError}</Text>}
              {isSharing && (
                <Text type="supporting">
                  Link to this song: {typeof window === 'undefined' ? '' : window.location.href}
                </Text>
              )}
              {track.isMine && (
                <Switch
                  label="Public"
                  description="Others can find and play this song."
                  value={track.isPublic}
                  onChange={on => change(social.setPublic(track.id, on))}
                />
              )}
            </VStack>
          </StackItem>
        </HStack>
      </Card>
      {track.prompt && (
        <Section title="How it was described">
          <Text>{track.prompt}</Text>
          {track.summary && <Text type="supporting">{track.summary}</Text>}
        </Section>
      )}
      <Section title="Add to a playlist" isEmpty={data.myPlaylists.length === 0} empty="Create a playlist in your Library first.">
        <HStack gap={2} wrap="wrap">
          {data.myPlaylists.map(p => (
            <Button
              key={p.id}
              label={p.hasTrack ? `Remove from ${p.title}` : `Add to ${p.title}`}
              size="sm"
              variant={p.hasTrack ? 'primary' : 'secondary'}
              onClick={() => change(social.setInPlaylist(p.id, track.id, !p.hasTrack))}
            />
          ))}
        </HStack>
      </Section>
      {data.more.length > 0 ? (
        <Section title="More like this">
          <SongList songs={data.more} />
        </Section>
      ) : (
        <EmptyState title="Nothing similar yet" />
      )}
    </Page>
  );
}
