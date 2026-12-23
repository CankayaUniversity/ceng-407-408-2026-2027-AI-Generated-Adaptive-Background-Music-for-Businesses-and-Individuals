'use client';

import {Suspense} from 'react';
import {ReportScreen} from '../../features/social/ReportScreen';

export default function ReportPage() {
  return (
    <Suspense>
      <ReportScreen />
    </Suspense>
  );
}
