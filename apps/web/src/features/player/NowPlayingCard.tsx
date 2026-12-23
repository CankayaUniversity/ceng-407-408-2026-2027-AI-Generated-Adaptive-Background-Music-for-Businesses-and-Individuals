'use client';

import NextLink from 'next/link';
import {Card} from '@astryxdesign/core/Card';
import {HStack, VStack, StackItem} from '@astryxdesign/core/Layout';
import {Button} from '@astryxdesign/core/Button';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Icon} from '@astryxdesign/core/Icon';
import {SpeakerWaveIcon} from '@heroicons/react/24/outline';
import {MoodArt} from '../mood/MoodArt';
import {LikeButton, SeekBar, TransportControls, VolumeControl} from './controls';
import {usePlayer} from './PlayerProvider';
import {formatDuration} from './types';

/**
 * Soft white-to-blue wash behind the player. Built only from theme tokens, so it
 * follows light and dark mode: the card colour fades into the lightest blues.
 */
const playerBackground = {
  background:
    'linear-gradient(135deg, var(--color-background-card) 0%, var(--color-background-card) 30%, var(--color-data-blue-1) 70%, var(--color-background-blue) 100%)',
};

/** The large "now playing" card on Home; it controls the shared player. */
export function NowPlayingCard() {
  const player = usePlayer();
  // Before anything was started, the newest song is ready to play.
  const track = player.current ?? player.tracks[0];

  if (!track) {
    return (
      <Card elevation="low" padding={6}>
        <EmptyState
          title="No songs yet"
          description={player.error ?? 'Analyze your venue’s mood, then generate the first song.'}
          actions={<Button label="Analyze mood" variant="primary" href="/mood" as={NextLink} />}
        />
      </Card>
    );
  }

  return (
    <Card elevation="low" padding={0}>
      <VStack gap={5} padding={6} height="100%" vAlign="between" style={playerBackground}>
        <HStack gap={5} vAlign="center">
          <MoodArt mood={track.mood} size={132} />
          <StackItem size="fill">
            <VStack gap={2}>
              <HStack gap={2} vAlign="center" hAlign="between">
                <HStack gap={1.5} vAlign="center">
                  <Icon icon={SpeakerWaveIcon} size="sm" color="accent" />
                  <Text type="supporting" color="accent" weight="medium">
                    Now Playing
                  </Text>
                </HStack>
                <LikeButton track={track} />
              </HStack>
              <Heading level={2} maxLines={1}>
                {track.title}
              </Heading>
              <Text color="secondary">
                {track.credit} · {formatDuration(track.durationSec)}
              </Text>
            </VStack>
          </StackItem>
        </HStack>

        <SeekBar track={track} />

        <HStack gap={4} vAlign="center" hAlign="between" wrap="wrap">
          <TransportControls track={track} />
          <VolumeControl width={200} />
        </HStack>
      </VStack>
    </Card>
  );
}
