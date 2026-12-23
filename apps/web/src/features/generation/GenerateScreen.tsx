'use client';

import {useCallback, useEffect, useRef, useState} from 'react';
import {Layout, LayoutContent, VStack} from '@astryxdesign/core/Layout';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Icon} from '@astryxdesign/core/Icon';
import {Banner} from '@astryxdesign/core/Banner';
import {Spinner} from '@astryxdesign/core/Spinner';
import {MusicalNoteIcon} from '@heroicons/react/24/outline';
import {useMoodSession} from '../mood/MoodSession';
import type {MoodVector} from '../mood/types';
import {moodDistance} from '../music/library';
import {usePlayer} from '../player/PlayerProvider';
import {GenerationSettingsCard} from './GenerationSettingsCard';
import {PromptReviewCard} from './PromptReviewCard';
import {GenerationProgressCard} from './GenerationProgressCard';
import {generationService} from './service';
import type {GenerationJob, GenerationRequest, PlannedPrompt} from './types';

type Phase = 'setup' | 'planning' | 'review' | 'generating';

function EmptyState({isPlanning}: {isPlanning: boolean}) {
  return (
    <Card padding={8} variant="muted">
      <VStack gap={3} hAlign="center">
        {isPlanning ? <Spinner size="xl" /> : <Icon icon={MusicalNoteIcon} size="lg" color="accent" />}
        <Heading level={3} justify="center">
          {isPlanning ? 'Planning your playlist…' : 'No songs yet'}
        </Heading>
        <Text color="secondary" justify="center">
          {isPlanning
            ? 'The AI is writing one prompt per song from your mood.'
            : 'Pick a mood on the left and press “Plan songs”. You will review the prompts before anything is generated.'}
        </Text>
      </VStack>
    </Card>
  );
}

/**
 * Generate screen: mood -> planned prompts (editable) -> generated songs.
 * Talks only to `generationService`.
 */
/** Up to this distance the room's description still fits the chosen mood. */
const SAME_ROOM_DISTANCE = 0.4;

export function GenerateScreen({currentMood}: {currentMood: MoodVector}) {
  const {lastAnalysis} = useMoodSession();
  const player = usePlayer();
  const [request, setRequest] = useState<GenerationRequest>({
    mood: currentMood,
    description: '',
    durationSec: 120,
  });
  const [phase, setPhase] = useState<Phase>('setup');
  const [prompts, setPrompts] = useState<PlannedPrompt[]>([]);
  const [jobs, setJobs] = useState<Record<string, GenerationJob>>({});
  const [error, setError] = useState<string | null>(null);
  // The request the current prompts were planned with; later edits to the form
  // do not change them.
  const generatingRequest = useRef(request);
  // A finished song starts by itself unless other music is already playing by then.
  const startWhenReady = useRef(true);
  useEffect(() => {
    startWhenReady.current = !player.isPlaying;
  }, [player.isPlaying]);

  const plan = useCallback(async () => {
    setError(null);
    setPhase('planning');
    const isSameRoom =
      lastAnalysis && moodDistance(lastAnalysis.mood, request.mood) <= SAME_ROOM_DISTANCE;
    const withRoom = {...request, room: isSameRoom ? lastAnalysis : undefined};
    try {
      const planned = await generationService.planPrompts(withRoom);
      generatingRequest.current = withRoom;
      setPrompts(planned);
      setPhase('review');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not plan the playlist.');
      setPhase('setup');
    }
  }, [request, lastAnalysis]);

  const runJob = async (prompt: PlannedPrompt) => {
    setJobs(j => ({...j, [prompt.id]: {promptId: prompt.id, status: 'generating'}}));
    try {
      const track = await generationService.generateTrack(prompt, generatingRequest.current);
      setJobs(j => ({...j, [prompt.id]: {promptId: prompt.id, status: 'ready', track}}));
      await player.refresh();
      if (startWhenReady.current) {
        player.play(track);
      }
    } catch (e) {
      setJobs(j => ({
        ...j,
        [prompt.id]: {
          promptId: prompt.id,
          status: 'failed',
          error: e instanceof Error ? e.message : 'Generation failed.',
        },
      }));
    }
  };

  /** Each song costs credits, so only the first one starts by itself. */
  const generate = () => {
    generatingRequest.current = {...generatingRequest.current, durationSec: request.durationSec};
    setJobs(Object.fromEntries(prompts.map(p => [p.id, {promptId: p.id, status: 'planned'}])));
    setPhase('generating');
    void runJob(prompts[0]);
  };

  const startOver = () => {
    setPrompts([]);
    setJobs({});
    setPhase('setup');
  };

  return (
    <Layout
      height="fill"
      content={
        <LayoutContent padding={6}>
          <VStack gap={6}>
            <VStack gap={1}>
              <Heading level={1}>Generate Music</Heading>
              <Text color="secondary">
                Turn a mood into a playlist of original songs. Review the AI’s plan, then generate.
              </Text>
            </VStack>

            {error && <Banner status="error" title="Something went wrong" description={error} />}

            <Grid columns={{minWidth: 400, max: 2, repeat: 'fit'}} gap={5} align="start">
              <GenerationSettingsCard
                request={request}
                onChange={setRequest}
                currentMood={currentMood}
                onPlan={plan}
                isPlanning={phase === 'planning'}
                isLocked={phase === 'generating'}
              />

              {(phase === 'setup' || phase === 'planning') && (
                <EmptyState isPlanning={phase === 'planning'} />
              )}

              {phase === 'review' && (
                <PromptReviewCard
                  prompts={prompts}
                  onChange={(id, text) =>
                    setPrompts(ps => ps.map(p => (p.id === id ? {...p, prompt: text} : p)))
                  }
                  onRemove={id => setPrompts(ps => ps.filter(p => p.id !== id))}
                  onReplan={plan}
                  onGenerate={generate}
                />
              )}

              {phase === 'generating' && (
                <GenerationProgressCard
                  prompts={prompts}
                  jobs={jobs}
                  mood={generatingRequest.current.mood}
                  playingId={
                    player.isPlaying
                      ? (prompts.find(p => jobs[p.id]?.track?.id === player.current?.id)?.id ?? null)
                      : null
                  }
                  onTogglePlay={id => {
                    const track = jobs[id]?.track;
                    if (track) {
                      player.toggle(track);
                    }
                  }}
                  onGenerate={id => {
                    const prompt = prompts.find(p => p.id === id);
                    if (prompt) {
                      void runJob(prompt);
                    }
                  }}
                  onStartOver={startOver}
                />
              )}
            </Grid>
          </VStack>
        </LayoutContent>
      }
    />
  );
}

export default GenerateScreen;
