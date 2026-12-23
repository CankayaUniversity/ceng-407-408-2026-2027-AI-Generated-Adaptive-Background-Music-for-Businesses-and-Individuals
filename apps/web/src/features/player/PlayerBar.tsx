'use client';

import NextLink from 'next/link';
import {Card} from '@astryxdesign/core/Card';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Link} from '@astryxdesign/core/Link';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {Text} from '@astryxdesign/core/Text';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {
  ArrowsPointingOutIcon,
  ChatBubbleBottomCenterTextIcon,
  ForwardIcon,
  QueueListIcon,
  ViewColumnsIcon,
} from '@heroicons/react/24/outline';
import {PauseIcon, PlayIcon} from '@heroicons/react/24/solid';
import {MoodArt} from '../mood/MoodArt';
import {LikeButton, PlaybackMenu, SeekBar, TransportControls, VolumeControl} from './controls';
import {FullScreenPlayer} from './FullScreenPlayer';
import {WIDE} from './NowPlayingPanel';
import {usePlayer} from './PlayerProvider';
import {usePlayerView, type PlayerTab} from './PlayerView';
import {useShortcuts} from './useShortcuts';

/**
 * The bar under every page once a song was started: song on the left, controls in
 * the middle, panels and volume on the right. Phones get a small version that
 * opens the full screen player.
 */
export function PlayerBar() {
  const {current, isPlaying, position, duration, toggle, next, error} = usePlayer();
  const {panel, setPanel, setFullScreen} = usePlayerView();
  const isNarrow = useMediaQuery('(max-width: 767px)');
  const isWide = useMediaQuery(WIDE);
  useShortcuts();

  if (!current) {
    return null;
  }

  // Without room for a side column the same content opens in full screen.
  const panelButton = (tab: PlayerTab, label: string, icon: typeof QueueListIcon) => {
    const isOpen = isWide && panel === tab;
    return (
      <IconButton
        label={label}
        tooltip={label}
        variant={isOpen ? 'secondary' : 'ghost'}
        icon={<Icon icon={icon} color={isOpen ? 'accent' : undefined} />}
        onClick={() => (isWide ? setPanel(isOpen ? null : tab) : setFullScreen(tab))}
      />
    );
  };

  if (isNarrow) {
    return (
      <VStack paddingInline={2} paddingBlock={2}>
        <Card elevation="low" padding={2} role="region" aria-label="Player">
          <VStack gap={2}>
            <HStack gap={2} vAlign="center">
              <VStack width={40}>
                <MoodArt mood={current.mood} size={40} />
              </VStack>
              <StackItem size="fill">
                <VStack gap={0}>
                  <Link onClick={() => setFullScreen('now')} label={`Open player for ${current.title}`}>
                    {current.title}
                  </Link>
                  <Text type="supporting" maxLines={1}>
                    {error ?? current.credit}
                  </Text>
                </VStack>
              </StackItem>
              <LikeButton track={current} />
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
            <ProgressBar
              label="Track position"
              isLabelHidden
              value={position}
              max={Math.max(1, duration)}
            />
          </VStack>
        </Card>
        <FullScreenPlayer />
      </VStack>
    );
  }

  return (
    <VStack paddingInline={3} paddingBlock={2}>
      <Card elevation="low" padding={3} role="region" aria-label="Player">
        <HStack gap={4} vAlign="center">
          <StackItem size="fill">
            <HStack gap={3} vAlign="center">
              {/* A fixed column, so the cover is not squeezed by a long title. */}
              <VStack width={56}>
                <MoodArt mood={current.mood} size={56} />
              </VStack>
              <VStack gap={0}>
                <Link href={`/track?id=${current.id}`} as={NextLink}>
                  {current.title}
                </Link>
                <Text type="supporting" maxLines={1}>
                  {error ?? current.credit}
                </Text>
              </VStack>
              <LikeButton track={current} />
            </HStack>
          </StackItem>
          <VStack gap={1} hAlign="center" width="40%">
            <TransportControls track={current} />
            <SeekBar track={current} />
          </VStack>
          <StackItem size="fill">
            <HStack gap={1} vAlign="center" hAlign="end" wrap="wrap">
              {isWide && panelButton('now', 'Now playing panel', ViewColumnsIcon)}
              {panelButton('lyrics', 'Lyrics', ChatBubbleBottomCenterTextIcon)}
              {panelButton('queue', 'Queue', QueueListIcon)}
              <PlaybackMenu />
              <VolumeControl width={isWide ? 140 : 110} />
              <IconButton
                label="Full screen"
                tooltip="Full screen"
                variant="ghost"
                icon={<Icon icon={ArrowsPointingOutIcon} />}
                onClick={() => setFullScreen('now')}
              />
            </HStack>
          </StackItem>
        </HStack>
      </Card>
      <FullScreenPlayer />
    </VStack>
  );
}
