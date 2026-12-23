'use client';

import {Suspense} from 'react';
import {ProfileScreen} from '../../features/social/ProfileScreen';

export default function ProfilePage() {
  return (
    <Suspense>
      <ProfileScreen />
    </Suspense>
  );
}
