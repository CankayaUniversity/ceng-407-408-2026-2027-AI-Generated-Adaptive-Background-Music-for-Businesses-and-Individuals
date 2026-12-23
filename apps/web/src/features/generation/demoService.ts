/**
 * Plans and generates songs on the demo server. Planning always returns five
 * songs. Generating costs ElevenLabs credits and runs one song at a time.
 */

import {ApiError, postJson, request} from '../api/client';
import {rememberMood, toTrack, type TrackResponse} from '../player/trackApi';
import type {GenerationService} from './types';

const POLL_MS = 3000;
/** A song keeps generating on the server through short connection problems. */
const MAX_FAILED_POLLS = 10;

interface PlanResponse {
  prompts: Array<{title: string; prompt: string; length_ms: number; instrumental: boolean}>;
}

interface JobResponse {
  job_id: string;
  status: 'generating' | 'ready' | 'failed';
  track: TrackResponse | null;
  error: string | null;
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const demoGenerationService: GenerationService = {
  async planPrompts({mood, description, room}) {
    const summary = [room?.summary, description.trim()].filter(Boolean).join(' ');
    const plan = await postJson<PlanResponse>('/api/plan', {
      ...mood,
      summary: summary.slice(0, 1000),
      tags: room?.tags ?? [],
    });
    return plan.prompts.map((p, i) => ({
      id: `${Date.now()}-${i}`,
      title: p.title,
      prompt: p.prompt,
      isInstrumental: p.instrumental,
    }));
  },

  async generateTrack(prompt, {mood, durationSec, room}) {
    let job = await postJson<JobResponse>('/api/generate', {
      title: prompt.title,
      prompt: prompt.prompt,
      length_ms: durationSec * 1000,
      instrumental: prompt.isInstrumental ?? true,
      summary: room?.summary ?? '',
    });
    const path = `/api/generate/${encodeURIComponent(job.job_id)}`;
    let failedPolls = 0;
    while (job.status === 'generating') {
      await wait(POLL_MS);
      try {
        job = await request<JobResponse>(path);
        failedPolls = 0;
      } catch (e) {
        const isLost = e instanceof ApiError && e.status === 404;
        if (isLost || ++failedPolls >= MAX_FAILED_POLLS) {
          throw e;
        }
      }
    }
    if (job.status === 'failed' || !job.track) {
      throw new Error(job.error ?? 'Generation failed.');
    }
    rememberMood(job.track.id, mood);
    return toTrack(job.track);
  },
};
