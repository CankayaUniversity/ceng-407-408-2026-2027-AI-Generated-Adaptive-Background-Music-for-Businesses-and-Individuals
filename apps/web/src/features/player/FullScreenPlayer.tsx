'use client';

import {Dialog} from '@astryxdesign/core/Dialog';
import {Heading} from '@astryxdesign/core/Heading';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Tab, TabList} from '@astryxdesign/core/TabList';
import {Text} from '@astryxdesign/core/Text';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {ChevronDownIcon} from '@heroicons/react/24/outline';
import {MoodArt} from '../mood/MoodArt';
import {LikeButton, PlaybackMenu, SeekBar, TransportControls, VolumeControl} from './controls';
import {LyricsView} from './LyricsView';
import {usePlayer} from './PlayerProvider';
import {usePlayerView, type PlayerTab} from './PlayerView';
import {QueueList} from './QueueList';

/** The player over the whole window; on phones it is the main player. */
export function FullScreenPlayer() {
  const {current} = usePlayer();
  const {fullScreen, setFullScreen} = usePlayerView();
  const isNarrow = useMediaQuery('(max-width: 767px)');
  if (!current) {
    return null;
  }
  // Wide screens show the song and one side tab next to each other.
  const side: PlayerTab = fullScreen === 'queue' ? 'queue' : 'lyrics';

  const song = (
    <VStack gap={4} hAlign="center" width="100%" maxWidth={440}>
      <MoodArt mood={current.mood} size={isNarrow ? 240 : 320} />
      <HStack gap={2} vAlign="center" hAlign="between" width="100%">
        <StackItem size="fill">
          <VStack gap={0}>
            <Heading level={2} maxLines={2}>
              {current.title}
            </Heading>
            <Text color="secondary">{current.credit}</Text>
          </VStack>
        </StackItem>
        <LikeButton track={current} />
      </HStack>
      <SeekBar track={current} />
      <TransportControls track={current} size="lg" />
      <HStack gap={3} vAlign="center" hAlign="between" width="100%">
        <VolumeControl />
        <PlaybackMenu />
      </HStack>
    </VStack>
  );

  return (
    <Dialog
      variant="fullscreen"
      isOpen={fullScreen !== null}
      onOpenChange={open => !open && setFullScreen(null)}
      aria-label="Full screen player"
      padding={isNarrow ? 4 : 6}>
      <VStack gap={4} height="100%">
        <HStack hAlign="between" vAlign="center" gap={3}>
          <IconButton
            label="Close full screen"
            variant="ghost"
            icon={<Icon icon={ChevronDownIcon} />}
            onClick={() => setFullScreen(null)}
          />
          <TabList
            value={isNarrow ? (fullScreen ?? 'now') : side}
            onChange={v => setFullScreen(v as PlayerTab)}>
            {isNarrow ? <Tab value="now" label="Song" /> : null}
            <Tab value="lyrics" label="Lyrics" />
            <Tab value="queue" label="Queue" />
          </TabList>
        </HStack>
        <StackItem size="fill" style={{minHeight: 0, overflowY: 'auto', overflowX: 'hidden'}}>
          {isNarrow ? (
            fullScreen === 'queue' ? (
              <QueueList />
            ) : fullScreen === 'lyrics' ? (
              <LyricsView />
            ) : (
              <VStack hAlign="center">{song}</VStack>
            )
          ) : (
            <HStack gap={10} height="100%" hAlign="center" vAlign="center">
              {song}
              <VStack width={440} height="100%" style={{overflow: 'auto'}}>
                {side === 'queue' ? <QueueList /> : <LyricsView />}
              </VStack>
            </HStack>
          )}
        </StackItem>
      </VStack>
    </Dialog>
  );
}
