/**
 * The generation service the UI uses. `mockGenerationService` has the same shape
 * and works without a server.
 */

import {demoGenerationService} from './demoService';
import type {GenerationService} from './types';

export const generationService: GenerationService = demoGenerationService;

/** The demo server always plans this many songs. */
export const SONGS_PER_PLAN = 5;
