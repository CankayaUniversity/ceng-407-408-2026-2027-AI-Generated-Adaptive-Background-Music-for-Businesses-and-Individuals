'use client';

import {useCallback, useEffect, useState} from 'react';
import {message} from './api';

/** Loads something once per `key`; `reload` reads it again after a change. */
export function useResource<T>(load: () => Promise<T>, key = '') {
  const [state, setState] = useState<{key: string; data: T | null; error: string | null}>({
    key,
    data: null,
    error: null,
  });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let isStale = false;
    load().then(
      data => !isStale && setState({key, data, error: null}),
      (e: unknown) => !isStale && setState({key, data: null, error: message(e)}),
    );
    return () => {
      isStale = true;
    };
    // `load` is a new function on every render; `key` says when it asks for something else.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  const reload = useCallback(() => setVersion(v => v + 1), []);
  // Do not show the previous key's data under the new key.
  const isCurrent = state.key === key;
  return {
    data: isCurrent ? state.data : null,
    error: isCurrent ? state.error : null,
    reload,
  };
}
