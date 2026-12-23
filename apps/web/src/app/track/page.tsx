'use client';

import {Suspense} from 'react';
import {TrackScreen} from '../../features/social/TrackScreen';

export default function TrackPage() {
  return (
    <Suspense>
      <TrackScreen />
    </Suspense>
  );
}
