import { motion, useIsPresent } from 'motion/react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { fade, fadeOut } from '@/lib/motion'

import { stopCamera } from './camera-store'
import { CameraVideo } from './camera-video'
import type { Interval } from './open-camera'
import styles from './room-watch.module.css'
import { useRoomWatch } from './use-room-watch'

type RoomWatchProps = {
  stream: MediaStream
  interval: Interval
}

export function RoomWatch({ stream, interval }: RoomWatchProps) {
  const text = useTranslations('mood')
  const isPresent = useIsPresent()
  const [video, setVideo] = useState<HTMLVideoElement>()
  const message = useRoomWatch(isPresent ? video : undefined, Number(interval))

  return (
    <motion.aside
      className={styles.watch}
      aria-label={text('automatic.watch.title')}
      inert={!isPresent}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8, transition: fadeOut }}
      transition={fade}
      data-room-watch
    >
      <span className={styles.picture}>
        <CameraVideo stream={stream} className={styles.video} onReady={setVideo} />

        <span className={styles.light} />
      </span>

      <div className={styles.texts}>
        <Link className={styles.title} href="/mood">
          {text('automatic.watch.title')}
        </Link>

        <p className={styles.message} role="status">
          {message}
        </p>
      </div>

      <Button aria-label={text('automatic.watch.stop')} onClick={stopCamera}>
        {text('camera.stop')}
      </Button>
    </motion.aside>
  )
}
