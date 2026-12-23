'use client';

import {Card} from '@astryxdesign/core/Card';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Slider} from '@astryxdesign/core/Slider';
import {Text} from '@astryxdesign/core/Text';
import {BackwardIcon, ForwardIcon} from '@heroicons/react/24/outline';
import {PauseIcon, PlayIcon} from '@heroicons/react/24/solid';
import {MoodArt} from '../mood/MoodArt';
import {usePlayer} from './PlayerProvider';
import {formatDuration} from './types';

/** Slim player under every page once a song was started. */
export function PlayerBar() {
  const {current, isPlaying, position, duration, toggle, next, previous, seek} = usePlayer();
  if (!current) {
    return null;
  }
  return (
    <VStack paddingInline={6} paddingBlock={3}>
      <Card elevation="low" padding={3} role="region" aria-label="Player">
        <HStack gap={4} vAlign="center">
          <MoodArt mood={current.mood} size={44} />
          <StackItem size="fill">
            <VStack gap={0}>
              <Text weight="semibold" maxLines={1}>
                {current.title}
              </Text>
              <Text type="supporting" hasTabularNumbers>
                {formatDuration(position)} / {formatDuration(duration)}
              </Text>
            </VStack>
          </StackItem>
          <StackItem size="fill">
            <Slider
              label="Track position"
              isLabelHidden
              min={0}
              max={Math.max(1, Math.floor(duration))}
              value={Math.min(Math.floor(position), Math.max(1, Math.floor(duration)))}
              onChange={(v: number) => seek(v)}
              formatValue={formatDuration}
              valueDisplay="none"
            />
          </StackItem>
          <HStack gap={1} vAlign="center">
            <IconButton
              label="Previous track"
              variant="ghost"
              icon={<Icon icon={BackwardIcon} />}
              onClick={previous}
            />
            <IconButton
              label={isPlaying ? 'Pause' : 'Play'}
              variant="primary"
              icon={<Icon icon={isPlaying ? PauseIcon : PlayIcon} />}
              onClick={() => toggle()}
            />
            <IconButton
              label="Next track"
              variant="ghost"
              icon={<Icon icon={ForwardIcon} />}
              onClick={next}
            />
          </HStack>
        </HStack>
      </Card>
    </VStack>
  );
}
