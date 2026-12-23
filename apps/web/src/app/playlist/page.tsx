'use client';

import {Suspense} from 'react';
import {PlaylistScreen} from '../../features/social/PlaylistScreen';

export default function PlaylistPage() {
  return (
    <Suspense>
      <PlaylistScreen />
    </Suspense>
  );
}
