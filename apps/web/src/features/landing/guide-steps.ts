import {
  CameraIcon,
  FaceSmileIcon,
  FlagIcon,
  MapIcon,
  MusicalNoteIcon,
  SpeakerWaveIcon,
  BuildingStorefrontIcon,
} from '@heroicons/react/24/outline'

export const guideSteps = [
  { name: 'goal', Icon: FlagIcon },
  { name: 'scope', Icon: MapIcon },
  { name: 'place', Icon: BuildingStorefrontIcon },
  { name: 'photo', Icon: CameraIcon },
  { name: 'mood', Icon: FaceSmileIcon },
  { name: 'songs', Icon: MusicalNoteIcon },
  { name: 'listen', Icon: SpeakerWaveIcon },
] as const

export type GuideStep = (typeof guideSteps)[number]['name']

export const guidePoints = ['first', 'second', 'third'] as const
