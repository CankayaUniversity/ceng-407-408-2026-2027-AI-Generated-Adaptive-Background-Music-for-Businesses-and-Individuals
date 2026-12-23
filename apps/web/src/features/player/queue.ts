import type {Track} from './types';

export type RepeatMode = 'off' | 'all' | 'one';

/** Puts `first` in front and the other ids after it in random order. */
export function shuffled(ids: string[], first: string | null): string[] {
  const rest = ids.filter(id => id !== first);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return first !== null && ids.includes(first) ? [first, ...rest] : rest;
}

/** `list` in shuffled order; songs that arrived after shuffling go to the end. */
export function inOrder(list: Track[], order: string[] | null): Track[] {
  if (!order) {
    return list;
  }
  const rank = (t: Track) => {
    const i = order.indexOf(t.id);
    return i === -1 ? order.length : i;
  };
  return [...list].sort((a, b) => rank(a) - rank(b));
}

/**
 * What plays after `anchorId`, in order. With `wrap` the list starts over, so it
 * ends just before the anchor.
 */
export function after(list: Track[], anchorId: string | null, wrap: boolean): Track[] {
  const i = list.findIndex(t => t.id === anchorId);
  if (i === -1) {
    return list;
  }
  return wrap ? [...list.slice(i + 1), ...list.slice(0, i)] : list.slice(i + 1);
}
