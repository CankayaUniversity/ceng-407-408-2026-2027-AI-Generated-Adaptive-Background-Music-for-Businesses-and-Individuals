'use client'

import { AnimatePresence } from 'motion/react'
import { useTranslations } from 'next-intl'
import { useEffect, useEffectEvent, useRef } from 'react'

import { useMessages } from '@/components/use-messages'
import { useMe } from '@/lib/session/session-provider'

import { isAutomatic, stopCamera, useCamera } from './camera-store'
import type { CameraState } from './open-camera'
import { RoomWatch } from './room-watch'

export function AutomaticCamera() {
  const text = useTranslations('mood.camera')
  const { showMessage } = useMessages()
  const camera = useCamera()
  const allowsPhotos = useMe()?.preferences.allows_photos ?? false
  const wasAutomatic = useRef(false)

  const tellAboutEnd = useEffectEvent((now: CameraState) => {
    if (wasAutomatic.current && (now.name === 'stopped' || now.name === 'failed')) {
      showMessage(text(now.name))
    }

    wasAutomatic.current = isAutomatic(now)
  })

  useEffect(() => tellAboutEnd(camera), [camera])

  useEffect(() => {
    if (!allowsPhotos) {
      stopCamera()
    }
  }, [allowsPhotos])

  useEffect(() => stopCamera, [])

  return (
    <AnimatePresence>
      {camera.name === 'on' && camera.interval !== null && (
        <RoomWatch key="watch" stream={camera.stream} interval={camera.interval} />
      )}
    </AnimatePresence>
  )
}
