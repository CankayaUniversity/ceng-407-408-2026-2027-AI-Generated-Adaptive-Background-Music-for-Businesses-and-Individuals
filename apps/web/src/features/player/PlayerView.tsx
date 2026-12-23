'use client';

import {createContext, useContext, useMemo, useState, type ReactNode} from 'react';

export type PlayerTab = 'now' | 'queue' | 'lyrics';

interface PlayerView {
  /** The side panel's tab; null while the panel is closed. */
  panel: PlayerTab | null;
  /** The full screen player's tab; null while it is closed. */
  fullScreen: PlayerTab | null;
  setPanel: (tab: PlayerTab | null) => void;
  setFullScreen: (tab: PlayerTab | null) => void;
}

const Context = createContext<PlayerView | null>(null);

/** Which parts of the player are open. */
export function PlayerViewProvider({children}: {children: ReactNode}) {
  const [panel, setPanel] = useState<PlayerTab | null>(null);
  const [fullScreen, setFullScreen] = useState<PlayerTab | null>(null);
  const value = useMemo(
    () => ({panel, fullScreen, setPanel, setFullScreen}),
    [panel, fullScreen],
  );
  return <Context value={value}>{children}</Context>;
}

export function usePlayerView(): PlayerView {
  const view = useContext(Context);
  if (!view) {
    throw new Error('usePlayerView needs a PlayerViewProvider');
  }
  return view;
}
