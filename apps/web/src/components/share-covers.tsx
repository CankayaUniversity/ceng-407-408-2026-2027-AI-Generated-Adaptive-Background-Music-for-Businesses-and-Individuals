import { drawCover, type CoverSong } from './cover-art/draw-cover'
import { chooseCoverSongs } from './playlist-cover'

const coverSize = 430

function Tile({ song, size }: { song: CoverSong; size: number }) {
  const { sky, shapes } = drawCover(song)

  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <linearGradient id="sky" x2="1" y2="1">
        <stop stopColor={sky[0]} />

        <stop stopColor={sky[1]} offset="1" />
      </linearGradient>

      <rect width="100" height="100" fill="url(#sky)" />

      {shapes.map(({ path, color, line, opacity = 1 }, place) => (
        <path
          key={place}
          d={path}
          fill={line === undefined ? color : 'none'}
          stroke={line === undefined ? 'none' : color}
          strokeWidth={line ?? 0}
          opacity={opacity}
        />
      ))}
    </svg>
  )
}

export function ShareCovers({ songs }: { songs: readonly CoverSong[] }) {
  const tiles = chooseCoverSongs(songs)
  const size = tiles.length > 1 ? coverSize / 2 : coverSize

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        flexShrink: 0,
        width: coverSize,
        height: coverSize,
        overflow: 'hidden',
        borderRadius: 40,
        background: '#cfe3fb',
      }}
    >
      {tiles.map((song) => (
        <Tile key={song.id} song={song} size={size} />
      ))}
    </div>
  )
}
