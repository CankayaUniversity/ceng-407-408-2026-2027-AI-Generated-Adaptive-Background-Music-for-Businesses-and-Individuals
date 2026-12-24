import { useCallback, useEffect, useState } from 'react'

import { findCameraProblem, openCamera, type CameraSide, type CameraState } from './open-camera'

export function useCamera() {
  const [state, setState] = useState<CameraState>({ name: 'off' })
  const [side, setSide] = useState<CameraSide>('environment')
  const isRunning = state.name === 'starting' || state.name === 'on'

  useEffect(() => (isRunning ? openCamera(side, setState) : undefined), [isRunning, side])

  const fail = useCallback((error: unknown) => setState({ name: findCameraProblem(error) }), [])

  return {
    state,
    start: () => setState({ name: 'starting' }),
    stop: () => setState({ name: 'off' }),
    switchSide: () => {
      setState({ name: 'starting' })
      setSide((current) => (current === 'user' ? 'environment' : 'user'))
    },
    fail,
  }
}
