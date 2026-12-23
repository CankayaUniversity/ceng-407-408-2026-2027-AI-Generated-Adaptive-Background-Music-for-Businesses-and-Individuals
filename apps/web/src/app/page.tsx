'use client';

import NextLink from 'next/link';
import {Layout, LayoutContent, HStack, VStack} from '@astryxdesign/core/Layout';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Avatar} from '@astryxdesign/core/Avatar';
import {BellIcon} from '@heroicons/react/24/outline';
import {NowPlayingCard} from '../features/player/NowPlayingCard';
import {QueueCard} from '../features/player/QueueCard';
import {useMoodSession} from '../features/mood/MoodSession';
import {CurrentMoodCard} from '../features/mood/CurrentMoodCard';
import {AdaptiveModeCard} from '../features/mood/AdaptiveModeCard';
import {SceneTiles} from '../features/mood/SceneTiles';
import {MoodHistoryCard} from '../features/mood/MoodHistoryCard';
import {
  adaptiveSettings,
  currentAnalysis,
  currentUser,
  moodHistory,
} from '../features/dashboard/mockData';

/** Home dashboard: what is playing, the current mood and how it changed today. */
export default function DashboardPage() {
  const {lastAnalysis} = useMoodSession();

  return (
    <Layout
      height="fill"
      content={
        <LayoutContent padding={6}>
          <VStack gap={6}>
            <HStack hAlign="between" vAlign="start" gap={4}>
              <VStack gap={1}>
                <Heading level={1}>Hello, {currentUser.firstName} 👋</Heading>
                <Text color="secondary">Music matched to your venue’s atmosphere.</Text>
              </VStack>
              <HStack gap={3} vAlign="center">
                <IconButton label="Notifications" variant="ghost" icon={<Icon icon={BellIcon} />} />
                <Avatar name={currentUser.firstName} />
              </HStack>
            </HStack>

            <Grid columns={{minWidth: 440, max: 2, repeat: 'fit'}} gap={5}>
              <NowPlayingCard />
              {lastAnalysis ? (
                <CurrentMoodCard analysis={lastAnalysis} />
              ) : (
                <Card padding={6}>
                  <EmptyState
                    title="No mood yet"
                    description="Take a snapshot or upload a photo, and the mood of your venue appears here."
                    actions={
                      <Button label="Analyze mood" variant="secondary" href="/mood" as={NextLink} />
                    }
                  />
                </Card>
              )}
            </Grid>

            <QueueCard title="Your Songs" />

            <Banner
              status="info"
              title="Sample data below"
              description="Adaptive mode, the venue details and the mood history are examples; the demo does not have them yet."
              isDismissable
            />

            <Grid columns={{minWidth: 440, max: 2, repeat: 'fit'}} gap={5} align="center">
              <AdaptiveModeCard
                initialEnabled={false}
                nextSnapshotInSec={adaptiveSettings.nextSnapshotInSec}
                lastMood={currentAnalysis.mood}
              />
              {currentAnalysis.scene && <SceneTiles scene={currentAnalysis.scene} />}
            </Grid>

            <MoodHistoryCard history={moodHistory} />
          </VStack>
        </LayoutContent>
      }
    />
  );
}
