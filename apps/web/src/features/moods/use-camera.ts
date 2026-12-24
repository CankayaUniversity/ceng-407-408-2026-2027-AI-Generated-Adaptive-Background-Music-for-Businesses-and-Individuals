import { useEffect, useState } from 'react'

import { findCameraProblem, openCamera, type CameraState } from './open-camera'

export function useCamera() {
  const [state, setState] = useState<CameraState>({ name: 'off' })
  const isRunning = state.name === 'starting' || state.name === 'on'

  useEffect(() => (isRunning ? openCamera(setState) : undefined), [isRunning])

  return {
    state,
    start: () => setState({ name: 'starting' }),
    stop: () => setState({ name: 'off' }),
    fail: (error: unknown) => setState({ name: findCameraProblem(error) }),
  }
}
