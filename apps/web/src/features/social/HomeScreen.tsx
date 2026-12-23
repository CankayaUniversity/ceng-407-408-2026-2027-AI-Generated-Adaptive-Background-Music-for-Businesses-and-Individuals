'use client';

import NextLink from 'next/link';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Grid} from '@astryxdesign/core/Grid';
import {HStack} from '@astryxdesign/core/Layout';
import {CurrentMoodCard} from '../mood/CurrentMoodCard';
import {useMoodSession} from '../mood/MoodSession';
import {NowPlayingCard} from '../player/NowPlayingCard';
import {usePlayer} from '../player/PlayerProvider';
import {social} from './api';
import {Section, SongList} from './lists';
import {Page} from './Page';
import {useSession} from './SessionProvider';
import {useResource} from './useResource';

/** Home: what is playing, the latest mood, and songs picked for this account. */
export function HomeScreen() {
  const {me} = useSession();
  const {lastAnalysis} = useMoodSession();
  const {tracks} = usePlayer();
  // Reload when a new song arrives.
  const home = useResource(social.home, `${me?.username}-${tracks.length}`);
  const data = me ? home.data : null;

  return (
    <Page
      title={me ? `Hello, ${me.name}` : 'Home'}
      subtitle="Music matched to your mood."
      error={me ? home.error : null}
      isLoading={!data}
      actions={
        <HStack gap={2}>
          <Button label="Analyze mood" variant="primary" href="/mood" as={NextLink} />
          <Button label="Generate" variant="secondary" href="/generate" as={NextLink} />
        </HStack>
      }>
      {data && (
        <>
          <Grid columns={{minWidth: 440, max: 2, repeat: 'fit'}} gap={5}>
            <NowPlayingCard />
            {lastAnalysis ? (
              <CurrentMoodCard analysis={lastAnalysis} />
            ) : (
              <Card padding={6}>
                <EmptyState
                  title="No mood yet"
                  description="Take a snapshot or upload a photo, and your mood appears here."
                  actions={<Button label="Analyze mood" variant="secondary" href="/mood" as={NextLink} />}
                />
              </Card>
            )}
          </Grid>
          <Grid columns={{minWidth: 440, max: 2, repeat: 'fit'}} gap={5} align="start">
            <Section title="Made for you" isEmpty={data.forYou.length === 0} empty="Add music you like in Edit profile.">
              <SongList songs={data.forYou} />
            </Section>
            <Section title="From people you follow" isEmpty={data.following.length === 0} empty="Follow profiles on Explore to fill this list.">
              <SongList songs={data.following} />
            </Section>
            <Section title="Recently played" isEmpty={data.recent.length === 0} empty="Songs you play appear here.">
              <SongList songs={data.recent} />
            </Section>
            <Section title="Your songs" isEmpty={data.mine.length === 0} empty="Songs you generate appear here.">
              <SongList songs={data.mine} />
            </Section>
          </Grid>
        </>
      )}
    </Page>
  );
}
