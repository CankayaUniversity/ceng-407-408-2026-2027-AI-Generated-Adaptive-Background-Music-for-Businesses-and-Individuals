import type { CoverSong } from '@/components/cover-art/draw-cover'

export const sampleCovers = {
  calm: { id: 'calm', genre: 'ambient', valence: 0.4, texture: -0.8, energy: -0.6 },
  friendly: { id: 'friendly', genre: 'bossa_nova', valence: 0.6, texture: -0.4, energy: 0.2 },
  electric: { id: 'electric', genre: 'electronic', valence: 0.2, texture: 0.9, energy: 0.7 },
  cafe: { id: 'cafe', genre: 'jazz', valence: 0.5, texture: -0.6, energy: -0.6 },
  restaurant: { id: 'restaurant', genre: 'soul', valence: 0.4, texture: -0.4, energy: 0 },
  shop: { id: 'shop', genre: 'pop', valence: 0.7, texture: 0, energy: 0.6 },
  gym: { id: 'gym', genre: 'house', valence: 0.2, texture: 0.9, energy: 0.8 },
  hotel: { id: 'hotel', genre: 'classical', valence: -0.2, texture: -0.7, energy: -0.5 },
  home: { id: 'home', genre: 'lofi', valence: 0.1, texture: -0.2, energy: 0.6 },
} as const satisfies Record<string, CoverSong>
