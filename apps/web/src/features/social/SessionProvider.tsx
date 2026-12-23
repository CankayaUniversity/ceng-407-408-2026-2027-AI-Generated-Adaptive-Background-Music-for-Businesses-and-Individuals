'use client';

import {createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode} from 'react';
import {usePathname, useRouter} from 'next/navigation';
import {ApiError} from '../api/client';
import {message, social, type Account} from './api';

interface Session {
  /** The signed-in account; null while loading or before onboarding. */
  me: Account | null;
  status: 'loading' | 'ready' | 'anonymous' | 'offline';
  error: string | null;
  reload: () => Promise<void>;
  setMe: (account: Account | null) => void;
}

const Context = createContext<Session | null>(null);

/** Knows who is using the app and sends newcomers to onboarding. */
export function SessionProvider({children}: {children: ReactNode}) {
  const [state, setState] = useState<Pick<Session, 'me' | 'status' | 'error'>>({
    me: null,
    status: 'loading',
    error: null,
  });
  const router = useRouter();
  const pathname = usePathname();

  const setMe = useCallback((account: Account | null) => {
    setState({me: account, status: account ? 'ready' : 'anonymous', error: null});
  }, []);

  const reload = useCallback(async () => {
    try {
      setMe(await social.me());
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        setMe(null);
      } else {
        setState({me: null, status: 'offline', error: message(e)});
      }
    }
  }, [setMe]);

  useEffect(() => {
    let isStale = false;
    social.me().then(
      account => !isStale && setMe(account),
      (e: unknown) => {
        if (!isStale) {
          if (e instanceof ApiError && e.status === 401) {
            setMe(null);
          } else {
            setState({me: null, status: 'offline', error: message(e)});
          }
        }
      },
    );
    return () => {
      isStale = true;
    };
  }, [setMe]);

  useEffect(() => {
    if (state.status === 'anonymous' && !pathname.startsWith('/onboarding')) {
      router.replace('/onboarding');
    }
  }, [state.status, pathname, router]);

  const value = useMemo(() => ({...state, reload, setMe}), [state, reload, setMe]);
  return <Context value={value}>{children}</Context>;
}

export function useSession(): Session {
  const session = useContext(Context);
  if (!session) {
    throw new Error('useSession needs a SessionProvider');
  }
  return session;
}
