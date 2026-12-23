/**
 * The analysis service the UI uses. `mockAnalysisService` has the same shape
 * and works without a server.
 */

import {demoAnalysisService} from './demoAnalysisService';
import type {MoodAnalysisService} from './types';

export const moodAnalysisService: MoodAnalysisService = demoAnalysisService;
