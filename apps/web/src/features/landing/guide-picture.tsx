import {
  CameraIcon,
  ChatBubbleBottomCenterTextIcon,
  FaceSmileIcon,
  MusicalNoteIcon,
  PhotoIcon,
  PlayIcon,
} from '@heroicons/react/24/solid'
import { useTranslations } from 'next-intl'

import { Cover } from '@/components/cover'

import styles from './guide-picture.module.css'
import type { GuideStep } from './guide-steps'
import { sampleCovers } from './sample-covers'
import { VenueIcon } from './venue-icon'

const covers = [sampleCovers.calm, sampleCovers.friendly, sampleCovers.electric]

const venues = ['cafe', 'restaurant', 'shop', 'gym', 'hotel', 'home'] as const

const sources = [
  { name: 'upload', Icon: PhotoIcon },
  { name: 'camera', Icon: CameraIcon },
  { name: 'words', Icon: ChatBubbleBottomCenterTextIcon },
] as const

const flow = [PhotoIcon, FaceSmileIcon, MusicalNoteIcon, PlayIcon]

const axes = [
  { name: 'valence', level: 'high', width: '75%' },
  { name: 'energy', level: 'middle', width: '50%' },
  { name: 'texture', level: 'low', width: '30%' },
] as const

export function GuidePicture({ step }: { step: GuideStep }) {
  const text = useTranslations()

  switch (step) {
    case 'goal':
    case 'songs':
      return (
        <div className={styles.covers} aria-hidden="true">
          {covers.map((song) => (
            <span key={song.id} className={styles.cover}>
              <Cover song={song} />

              {step === 'songs' && <MusicalNoteIcon />}
            </span>
          ))}
        </div>
      )
    case 'scope':
      return (
        <div className={styles.flow} aria-hidden="true">
          {flow.map((Icon, place) => (
            <span key={place}>
              <Icon />
            </span>
          ))}
        </div>
      )
    case 'place':
      return (
        <ul className={styles.tiles}>
          {venues.map((venue) => (
            <li key={venue}>
              <span className={styles.venue}>
                <VenueIcon venue={venue} />
              </span>

              {text(`venueTypes.${venue}`)}
            </li>
          ))}
        </ul>
      )
    case 'photo':
      return (
        <ul className={styles.tiles}>
          {sources.map(({ name, Icon }) => (
            <li key={name} className={styles.source}>
              <Icon aria-hidden="true" />

              {text(`mood.sources.${name}`)}
            </li>
          ))}
        </ul>
      )
    case 'mood':
      return (
        <ul className={styles.axes}>
          {axes.map(({ name, level, width }) => (
            <li key={name}>
              <strong>{text(`moodAxes.${name}.label`)}</strong>

              <span>{text(`moodAxes.${name}.${level}`)}</span>

              <i style={{ width }} />
            </li>
          ))}
        </ul>
      )
    case 'listen':
      return (
        <div className={styles.player} aria-hidden="true">
          <Cover song={sampleCovers.friendly} />

          <PlayIcon />
        </div>
      )
  }
}
