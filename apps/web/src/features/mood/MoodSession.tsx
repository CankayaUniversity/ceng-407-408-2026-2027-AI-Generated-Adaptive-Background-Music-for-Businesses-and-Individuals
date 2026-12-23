'use client';

import {createContext, useContext, useMemo, useState, type ReactNode} from 'react';
import type {MoodAnalysis} from './types';

interface MoodSession {
  /** The last analysis of this visit; kept in memory only, never the photo. */
  lastAnalysis: MoodAnalysis | null;
  setLastAnalysis: (analysis: MoodAnalysis) => void;
}

const Context = createContext<MoodSession | null>(null);

/** Shares the latest mood between Mood Analysis, Generate and Home. */
export function MoodSessionProvider({children}: {children: ReactNode}) {
  const [lastAnalysis, setLastAnalysis] = useState<MoodAnalysis | null>(null);
  const value = useMemo(() => ({lastAnalysis, setLastAnalysis}), [lastAnalysis]);
  return <Context value={value}>{children}</Context>;
}

export function useMoodSession(): MoodSession {
  const session = useContext(Context);
  if (!session) {
    throw new Error('useMoodSession needs a MoodSessionProvider');
  }
  return session;
}
