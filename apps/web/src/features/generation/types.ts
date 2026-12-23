/**
 * Contract between the Generate screen and whatever produces the music.
 *
 * The web app only depends on `GenerationService`. `demoService.ts`
 * implements it with the demo server (apps/demo), which calls the LLM and
 * ElevenLabs Music; `mockService.ts` works without a server.
 */

import type {MoodAnalysis, MoodVector} from '../mood/types';
import type {Track} from '../player/types';

export interface GenerationRequest {
  mood: MoodVector;
  /** Optional free-text description of the room, e.g. "rainy evening, candles". */
  description: string;
  /** Target length of each song in seconds. */
  durationSec: number;
  /** What the analysis saw, when the mood still comes from it. */
  room?: Pick<MoodAnalysis, 'summary' | 'tags'>;
}

/** One song the LLM planned; the user can edit or drop it before generating. */
export interface PlannedPrompt {
  id: string;
  title: string;
  prompt: string;
  isInstrumental?: boolean;
}

/** `planned` songs wait for the user: each generation costs credits. */
export type JobStatus = 'planned' | 'queued' | 'generating' | 'ready' | 'failed';

export interface GenerationJob {
  promptId: string;
  status: JobStatus;
  track?: Track;
  error?: string;
}

export interface GenerationService {
  /** Step 1: turn the mood into five varied song prompts. */
  planPrompts(request: GenerationRequest): Promise<PlannedPrompt[]>;
  /** Step 2: generate one song from an (edited) prompt. */
  generateTrack(prompt: PlannedPrompt, request: GenerationRequest): Promise<Track>;
}
