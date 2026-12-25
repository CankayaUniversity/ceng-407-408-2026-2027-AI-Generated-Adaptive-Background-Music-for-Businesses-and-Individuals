import type { Schema } from '@/lib/api/schema-type'

type Venue = Schema<'VenueType'>

const drawings: Record<Venue, string> = {
  cafe: 'M5 10h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-5Zm11 1h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3m3-3v3m3-3v3',
  restaurant: 'M6 3v5a2.5 2.5 0 0 0 5 0V3M8.5 3v18M18 21V3c-2.5 1.5-3.5 4.5-3.5 7.5V14H18',
  bar: 'M4 4h16l-8 9-8-9Zm8 9v7m-4 0h8M7 7.5h10',
  shop: 'M5 8h14l-1 13H6L5 8Zm4 3V6a3 3 0 0 1 6 0v5',
  gym: 'M7 6v12M4 9v6m13-9v12m3-9v6M7 12h10',
  hotel: 'M3 5v15m0-4h18v4m0-4v-3a3 3 0 0 0-3-3h-7v6M7 9.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  office: 'M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3m-3 4h3m-3 4h3',
  home: 'M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-5h4v5',
}

export function VenueDrawing({ venue }: { venue: Venue }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path d={drawings[venue]} />
    </svg>
  )
}
