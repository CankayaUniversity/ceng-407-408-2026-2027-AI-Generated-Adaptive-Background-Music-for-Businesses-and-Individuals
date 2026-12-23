'use client';

import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {VStack} from '@astryxdesign/core/Layout';
import {List, ListItem} from '@astryxdesign/core/List';
import {Text} from '@astryxdesign/core/Text';
import {XMarkIcon} from '@heroicons/react/24/outline';
import {PlayIcon} from '@heroicons/react/24/solid';
import {MoodArt} from '../mood/MoodArt';
import {usePlayer} from './PlayerProvider';
import type {Track} from './types';

const SHOWN = 20;

/** The current song, the songs added by hand and what the list plays next. */
export function QueueList() {
  const {current, queued, upcoming, jumpTo, removeFromQueue} = usePlayer();

  const row = (key: string, track: Track, onPlay?: () => void, onRemove?: () => void) => (
    <ListItem
      key={key}
      itemKey={key}
      startContent={<MoodArt mood={track.mood} size={40} />}
      label={track.title}
      description={track.credit}
      endContent={
        <>
          {onRemove && (
            <IconButton
              label={`Remove ${track.title} from the queue`}
              variant="ghost"
              size="sm"
              icon={<Icon icon={XMarkIcon} />}
              onClick={onRemove}
            />
          )}
          {onPlay && (
            <IconButton
              label={`Play ${track.title}`}
              variant="ghost"
              size="sm"
              icon={<Icon icon={PlayIcon} />}
              onClick={onPlay}
            />
          )}
        </>
      }
    />
  );

  return (
    <VStack gap={4}>
      {current && (
        <VStack gap={1}>
          <Text weight="semibold">Now playing</Text>
          <List edge="flush">{row('now', current)}</List>
        </VStack>
      )}
      {queued.length > 0 && (
        <VStack gap={1}>
          <Text weight="semibold">Next in queue</Text>
          <List edge="flush">
            {queued.map(item =>
              row(
                `q${item.key}`,
                item.track,
                () => jumpTo(item),
                () => removeFromQueue(item.key),
              ),
            )}
          </List>
        </VStack>
      )}
      <VStack gap={1}>
        <Text weight="semibold">Next up</Text>
        {upcoming.length === 0 ? (
          <Text type="supporting">The list ends after this song.</Text>
        ) : (
          <List edge="flush">
            {upcoming.slice(0, SHOWN).map(track => row(track.id, track, () => jumpTo(track)))}
          </List>
        )}
      </VStack>
    </VStack>
  );
}
