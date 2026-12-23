'use client';

import {useEffect} from 'react';
import {usePlayer} from './PlayerProvider';
import {usePlayerView} from './PlayerView';

/** Shown on the Help page; keep in step with the switch below. */
export const SHORTCUTS = [
  ['Space', 'Play or pause'],
  ['← / →', 'Back or forward 5 seconds'],
  ['Shift + ← / →', 'Previous or next song'],
  ['Shift + ↑ / ↓', 'Volume up or down'],
  ['M', 'Mute'],
  ['S', 'Shuffle'],
  ['R', 'Repeat'],
  ['F', 'Full screen'],
] as const;

export function useShortcuts() {
  const player = usePlayer();
  const {fullScreen, setFullScreen} = usePlayerView();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || !player.current) {
        return;
      }
      const target = e.target as HTMLElement;
      // Typing, and controls that use these keys themselves, keep them.
      if (
        target.closest(
          'input, textarea, select, [contenteditable="true"], [role="slider"], [role="menu"], [role="tab"], [role="radio"]',
        ) ||
        (e.key === ' ' && target.closest('button, a, [role="button"], [role="switch"], summary'))
      ) {
        return;
      }
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      switch (key) {
        case ' ':
          player.toggle();
          break;
        case 'ArrowLeft':
          if (e.shiftKey) player.previous();
          else player.seek(Math.max(0, player.position - 5));
          break;
        case 'ArrowRight':
          if (e.shiftKey) player.next();
          else player.seek(Math.min(player.duration, player.position + 5));
          break;
        case 'ArrowUp':
          if (!e.shiftKey) return;
          player.setVolume(Math.min(100, player.volume + 5));
          break;
        case 'ArrowDown':
          if (!e.shiftKey) return;
          player.setVolume(Math.max(0, player.volume - 5));
          break;
        case 'm':
          player.toggleMute();
          break;
        case 's':
          player.setIsShuffle(!player.isShuffle);
          break;
        case 'r':
          player.cycleRepeat();
          break;
        case 'f':
          setFullScreen(fullScreen ? null : 'now');
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [player, fullScreen, setFullScreen]);
}
