'use client';

import NextLink from 'next/link';
import {Card} from '@astryxdesign/core/Card';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {HStack, StackItem, VStack} from '@astryxdesign/core/Layout';
import {Link} from '@astryxdesign/core/Link';
import {Tab, TabList} from '@astryxdesign/core/TabList';
import {Text} from '@astryxdesign/core/Text';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {XMarkIcon} from '@heroicons/react/24/outline';
import {MoodArt} from '../mood/MoodArt';
import {LikeButton} from './controls';
import {LyricsView} from './LyricsView';
import {usePlayer} from './PlayerProvider';
import {usePlayerView, type PlayerTab} from './PlayerView';
import {QueueList} from './QueueList';

/** Wide enough for a column next to the page. */
export const WIDE = '(min-width: 1100px)';

/** The right-hand column with the song, the queue and the lyrics. */
export function NowPlayingPanel() {
  const {current} = usePlayer();
  const {panel, setPanel} = usePlayerView();
  const isWide = useMediaQuery(WIDE);
  if (!current || !panel || !isWide) {
    return null;
  }
  return (
    <VStack width={340} height="100%" paddingBlock={3} paddingInline={3}>
      <Card padding={4} height="100%" role="complementary" aria-label="Now playing panel">
        <VStack gap={3} height="100%">
          <HStack gap={2} vAlign="center" hAlign="between">
            <TabList
              value={panel}
              onChange={v => setPanel(v as PlayerTab)}
              size="sm">
              <Tab value="now" label="Now playing" />
              <Tab value="queue" label="Queue" />
              <Tab value="lyrics" label="Lyrics" />
            </TabList>
            <IconButton
              label="Close panel"
              variant="ghost"
              size="sm"
              icon={<Icon icon={XMarkIcon} />}
              onClick={() => setPanel(null)}
            />
          </HStack>
          <StackItem size="fill" style={{minHeight: 0, overflowY: 'auto', overflowX: 'hidden'}}>
            {panel === 'queue' ? (
              <QueueList />
            ) : panel === 'lyrics' ? (
              <LyricsView />
            ) : (
              <VStack gap={3} hAlign="center">
                <MoodArt mood={current.mood} size={292} />
                <HStack gap={2} vAlign="center" hAlign="between" width="100%">
                  <StackItem size="fill">
                    <VStack gap={0}>
                      <Link href={`/track?id=${current.id}`} as={NextLink}>
                        {current.title}
                      </Link>
                      <Text type="supporting">{current.credit}</Text>
                    </VStack>
                  </StackItem>
                  <LikeButton track={current} />
                </HStack>
                <Text type="supporting">{current.prompt}</Text>
              </VStack>
            )}
          </StackItem>
        </VStack>
      </Card>
    </VStack>
  );
}
