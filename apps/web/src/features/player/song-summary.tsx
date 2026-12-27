import { Drawer } from '@base-ui/react/drawer'
import {
  animate,
  motion,
  useDragControls,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react-sync'
import { useTranslations } from 'next-intl'
import { useRef } from 'react'

import { SongText } from '@/components/song-list/song-text'
import { usePlayer } from '@/lib/player/player'
import type { Song } from '@/lib/player/song'

import { CurrentCover } from './current-cover'
import styles from './song-summary.module.css'
import { findSwipedSong } from './swipe'

type SongSummaryProps = {
  song: Song
  onOpen: () => void
}

const settle = { type: 'spring', duration: 0.4, bounce: 0 } as const
const entranceOffset = 64

export function SongSummary({ song, onOpen }: SongSummaryProps) {
  const text = useTranslations('player')
  const next = usePlayer((player) => player.next)
  const previous = usePlayer((player) => player.previous)
  const isCalm = useReducedMotion()
  const controls = useDragControls()
  const wasMoved = useRef(false)
  const x = useMotionValue(0)
  const opacity = useTransform(x, [-160, 0, 160], [0, 1, 0])

  const finishSwipe = (offset: number, velocity: number) => {
    const swiped = findSwipedSong({ offset, velocity })

    if (!swiped) {
      animate(x, 0, { ...settle, velocity })

      return
    }

    if (swiped === 'next') {
      next()
    } else {
      previous()
    }

    x.jump(isCalm ? 0 : Math.sign(-offset) * entranceOffset)
    animate(x, 0, settle)
  }

  return (
    <motion.div
      className={styles.summary}
      style={{ x, opacity }}
      drag="x"
      dragControls={controls}
      dragDirectionLock
      dragListener={false}
      dragMomentum={false}
      onDragStart={() => {
        wasMoved.current = true
      }}
      onDragEnd={(_, { offset, velocity }) => finishSwipe(offset.x, velocity.x)}
    >
      <button
        type="button"
        className={styles.song}
        aria-label={`${text('full')}: ${song.title} ${song.maker.name}`}
        onClick={onOpen}
      >
        <span className={styles.cover}>
          <CurrentCover song={song} />
        </span>

        <SongText song={song} isPlain />
      </button>

      <Drawer.SwipeArea
        className={styles.swipeArea}
        style={{ touchAction: 'none' }}
        onPointerDown={(event) => {
          wasMoved.current = false
          controls.start(event)
        }}
        onClick={() => {
          if (!wasMoved.current) {
            onOpen()
          }
        }}
      />
    </motion.div>
  )
}
