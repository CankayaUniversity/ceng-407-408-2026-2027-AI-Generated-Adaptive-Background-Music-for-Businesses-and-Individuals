'use client';

import NextLink from 'next/link';
import {Card} from '@astryxdesign/core/Card';
import {HStack, VStack} from '@astryxdesign/core/Layout';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Link} from '@astryxdesign/core/Link';
import {List, ListItem} from '@astryxdesign/core/List';
import {MusicalNoteIcon} from '@heroicons/react/24/outline';
import {PauseIcon, PlayIcon} from '@heroicons/react/24/solid';
import {MoodArt} from '../mood/MoodArt';
import {usePlayer} from './PlayerProvider';
import {formatDuration} from './types';

/** The generated songs, newest first; the player walks this list. */
export function QueueCard({title = 'Queue', visible = 5}: {title?: string; visible?: number}) {
  const {tracks, current, isPlaying, toggle, error} = usePlayer();

  return (
    <Card padding={5}>
      <VStack gap={3}>
        <HStack hAlign="between" vAlign="center">
          <HStack gap={2} vAlign="center">
            <Icon icon={MusicalNoteIcon} color="blue" />
            <Heading level={3}>{title}</Heading>
            <Text color="secondary">({tracks.length})</Text>
          </HStack>
          {tracks.length > visible && (
            <Link href="/history" as={NextLink}>
              View All
            </Link>
          )}
        </HStack>
        {tracks.length === 0 ? (
          <Text color="secondary">{error ?? 'Songs you generate appear here.'}</Text>
        ) : (
          <List hasDividers edge="flush">
            {tracks.slice(0, visible).map(track => {
              const isThisPlaying = isPlaying && current?.id === track.id;
              return (
                <ListItem
                  key={track.id}
                  itemKey={track.id}
                  startContent={<MoodArt mood={track.mood} size={52} />}
                  label={track.title}
                  description={`${track.credit} · ${formatDuration(track.durationSec)}`}
                  endContent={
                    <IconButton
                      label={isThisPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                      variant={isThisPlaying ? 'primary' : 'secondary'}
                      icon={<Icon icon={isThisPlaying ? PauseIcon : PlayIcon} />}
                      onClick={() => toggle(track)}
                    />
                  }
                />
              );
            })}
          </List>
        )}
      </VStack>
    </Card>
  );
}
