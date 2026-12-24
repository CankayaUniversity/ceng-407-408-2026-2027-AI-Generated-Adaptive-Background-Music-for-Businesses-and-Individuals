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
import { VenueIcon } from './venue-icon'

const calm = { valence: 0.4, texture: -0.8, energy: -0.6 }
const friendly = { valence: 0.6, texture: -0.4, energy: 0.2 }
const electric = { valence: 0.2, texture: 0.9, energy: 0.7 }
const covers = [calm, friendly, electric]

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
          {covers.map((mood) => (
            <span key={mood.texture} className={styles.cover}>
              <Cover mood={mood} />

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

              {text(`landing.venues.${venue}`)}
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
          <Cover mood={friendly} />

          <PlayIcon />
        </div>
      )
  }
}
