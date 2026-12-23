/**
 * Photos and camera snapshots go to the demo server's vision LLM. It has no text
 * endpoint yet, so a written description is still estimated in the browser.
 */

import {request} from '../../api/client';
import {mockAnalysisService} from './mockAnalysisService';
import type {MoodAnalysisService} from './types';

interface MoodResponse {
  valence: number;
  texture: number;
  energy: number;
  summary: string;
  tags: string[];
}

export const demoAnalysisService: MoodAnalysisService = {
  async analyze(input) {
    if (input.kind === 'text') {
      // The estimate cannot see a room, so its guessed scene details are left out.
      return {...(await mockAnalysisService.analyze(input)), scene: undefined};
    }
    const form = new FormData();
    form.append('image', await (await fetch(input.dataUrl)).blob(), 'venue');
    const mood = await request<MoodResponse>('/api/mood', {method: 'POST', body: form});
    return {
      mood: {valence: mood.valence, energy: mood.energy, texture: mood.texture},
      summary: mood.summary,
      tags: mood.tags,
      analyzedAt: new Date().toISOString(),
    };
  },
};
