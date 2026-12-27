import { drawLogoBars } from '@/components/draw-logo-bars'
import { drawLogoWord } from '@/components/draw-logo-word'
import { logoArea } from '@/components/logo-bars'
import { nightCorner, nightWaves } from '@/components/night-shapes'
import { sharePictureSize } from '@/components/share-picture'
import { nightColors, nightPicture } from '@/lib/night-colors'

const logoSize = { width: 800, height: 158 }

const behind = {
  ...sharePictureSize,
  viewBox: '0 0 1200 1000',
  preserveAspectRatio: 'none',
}

const waveOpacity = { back: 0.38, front: 0.85 }

function Corner() {
  return (
    <svg {...behind} style={{ position: 'absolute', opacity: 0.85 }}>
      <linearGradient id="corner" x2="1" y2="1">
        <stop stopColor={nightColors.green} />

        <stop stopColor={nightColors.clear} stopOpacity="0.1" offset="1" />
      </linearGradient>

      <path fill="url(#corner)" d={nightCorner} />
    </svg>
  )
}

function Wave({ name, line }: (typeof nightWaves)[number]) {
  return (
    <svg {...behind} style={{ position: 'absolute', opacity: waveOpacity[name] }}>
      <linearGradient id="wave" x2="0.5" spreadMethod="repeat">
        <stop stopColor={nightColors.blue} />

        <stop stopColor={nightColors.mint} stopOpacity="0.7" offset="0.35" />

        <stop stopColor={nightColors.sky} offset="0.7" />

        <stop stopColor={nightColors.blue} offset="1" />
      </linearGradient>

      <path fill="url(#wave)" d={line} />
    </svg>
  )
}

export function LandingPicture() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        background: nightPicture,
      }}
    >
      <Corner />

      {nightWaves.map((wave) => (
        <Wave key={wave.name} {...wave} />
      ))}

      <svg {...logoSize} viewBox={logoArea} style={{ color: nightColors.text }}>
        {drawLogoBars('')}

        {drawLogoWord()}
      </svg>
    </div>
  )
}
