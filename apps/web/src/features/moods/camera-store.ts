import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

import {
  findCameraProblem,
  openCamera,
  type CameraSide,
  type CameraState,
  type Interval,
} from './open-camera'

type RoomCamera = {
  camera: CameraState
  side: CameraSide
  isShown: boolean
}

const cameras = createStore<RoomCamera>()(() => ({
  camera: { name: 'off' },
  side: 'environment',
  isShown: false,
}))

let close: () => void = () => undefined

function open(side: CameraSide) {
  close()
  cameras.setState({ side, camera: { name: 'starting' } })
  close = openCamera(side, (camera) => cameras.setState({ camera }))
}

function endWith(camera: CameraState) {
  close()
  cameras.setState({ camera })
}

export function useCamera(): CameraState {
  return useStore(cameras, ({ camera }) => camera)
}

export function isAutomatic(camera: CameraState): boolean {
  return camera.name === 'on' && camera.interval !== null
}

export function startCamera() {
  open(cameras.getState().side)
}

export function switchCamera() {
  open(cameras.getState().side === 'user' ? 'environment' : 'user')
}

export function stopCamera() {
  endWith({ name: 'off' })
}

export function failCamera(error: unknown) {
  endWith({ name: findCameraProblem(error) })
}

export function startAutomaticMode(interval: Interval) {
  const { camera } = cameras.getState()

  if (camera.name === 'on') {
    cameras.setState({ camera: { ...camera, interval } })
  }
}

export function stopAutomaticMode() {
  const { camera, isShown } = cameras.getState()

  if (camera.name !== 'on' || camera.interval === null) {
    return
  }

  if (isShown) {
    cameras.setState({ camera: { ...camera, interval: null } })
  } else {
    stopCamera()
  }
}

export function showCamera(): () => void {
  cameras.setState({ isShown: true })

  return () => {
    cameras.setState({ isShown: false })

    if (!isAutomatic(cameras.getState().camera)) {
      stopCamera()
    }
  }
}
