export type Tones = Record<'bright' | 'deep' | 'main' | 'strong', string>

export type Palette = {
  sky: readonly [string, string]
  tones: Tones
  wash: { light: string; dark: string }
}

export const palettes = {
  sage: {
    sky: ['#eaf5e3', '#b9dcb6'],
    tones: { main: '#7cba86', strong: '#2f7d5b', bright: '#f8cd72', deep: '#123f33' },
    wash: { light: '#bbe5b8', dark: '#234e21' },
  },
  sand: {
    sky: ['#fdeed7', '#f3c594'],
    tones: { main: '#ec9a5e', strong: '#b9573a', bright: '#fff6e6', deep: '#5a2f33' },
    wash: { light: '#f9cfa3', dark: '#673300' },
  },
  sky: {
    sky: ['#dff1ff', '#9fd0ff'],
    tones: { main: '#4a9cf0', strong: '#1d5fc4', bright: '#ffe08a', deep: '#0b2e6e' },
    wash: { light: '#b1ddff', dark: '#00447b' },
  },
  dawn: {
    sky: ['#f4ebff', '#c9b2f5'],
    tones: { main: '#9a7ae0', strong: '#5c3fb0', bright: '#ffc2a8', deep: '#2e1c66' },
    wash: { light: '#dfcdff', dark: '#4d2f77' },
  },
  mint: {
    sky: ['#e0fbf2', '#93e2cb'],
    tones: { main: '#35b79a', strong: '#0e7c77', bright: '#ffd98a', deep: '#07494a' },
    wash: { light: '#a3e8d4', dark: '#004a35' },
  },
  coral: {
    sky: ['#ffb08a', '#ff5e62'],
    tones: { main: '#ffd166', strong: '#c9184a', bright: '#fff1d6', deep: '#6a0f38' },
    wash: { light: '#ffc5c1', dark: '#751f23' },
  },
  sunflower: {
    sky: ['#ffdb57', '#ff9f1c'],
    tones: { main: '#ee4266', strong: '#540d6e', bright: '#fff6c2', deep: '#2f0743' },
    wash: { light: '#facea3', dark: '#6b3000' },
  },
  electric: {
    sky: ['#4d7cff', '#3a0ca3'],
    tones: { main: '#4cc9f0', strong: '#f72585', bright: '#d7f6ff', deep: '#1b0560' },
    wash: { light: '#d0d2ff', dark: '#3b367f' },
  },
  tropic: {
    sky: ['#1fe0ac', '#118ab2'],
    tones: { main: '#ffd166', strong: '#ef476f', bright: '#eafff8', deep: '#073b4c' },
    wash: { light: '#a3e2ff', dark: '#00446a' },
  },
  bubblegum: {
    sky: ['#ff9fd0', '#b5179e'],
    tones: { main: '#ffe45e', strong: '#7209b7', bright: '#fff0fa', deep: '#430568' },
    wash: { light: '#f8c5eb', dark: '#67235a' },
  },
  crimson: {
    sky: ['#8d1b3d', '#2b0a1e'],
    tones: { main: '#ff5d5d', strong: '#ffb86b', bright: '#ffe4d1', deep: '#14060f' },
    wash: { light: '#fdc4e2', dark: '#612e4b' },
  },
  neon: {
    sky: ['#5527c4', '#180d3d'],
    tones: { main: '#9d6bff', strong: '#38e8d8', bright: '#f5b8ff', deep: '#0d0626' },
    wash: { light: '#d3d1ff', dark: '#40347c' },
  },
  steel: {
    sky: ['#3c6783', '#14202c'],
    tones: { main: '#7fd1ff', strong: '#ff7a59', bright: '#f0f7ff', deep: '#0a1219' },
    wash: { light: '#bfdbf8', dark: '#2d455c' },
  },
  ember: {
    sky: ['#8a3515', '#1e1410'],
    tones: { main: '#ff8a3d', strong: '#ffd29a', bright: '#fff1df', deep: '#120a07' },
    wash: { light: '#f5cebe', dark: '#59392d' },
  },
  acid: {
    sky: ['#14694e', '#0a1c18'],
    tones: { main: '#b7f34d', strong: '#2bd98f', bright: '#efffd6', deep: '#05120e' },
    wash: { light: '#b5e3d7', dark: '#214b42' },
  },
  harbour: {
    sky: ['#276f9f', '#0d2743'],
    tones: { main: '#7bc4f0', strong: '#f2c14e', bright: '#e8f5ff', deep: '#071729' },
    wash: { light: '#b5dbff', dark: '#1e446d' },
  },
  plum: {
    sky: ['#7a5699', '#281a3b'],
    tones: { main: '#e0b1cb', strong: '#9f86c0', bright: '#fbe6f0', deep: '#170e24' },
    wash: { light: '#e0ccff', dark: '#4b3667' },
  },
  fog: {
    sky: ['#368f8a', '#0e3639'],
    tones: { main: '#9bddcf', strong: '#f4a259', bright: '#e6fff7', deep: '#062022' },
    wash: { light: '#aae4e8', dark: '#0e4b50' },
  },
  slate: {
    sky: ['#dbe5ef', '#93abc4'],
    tones: { main: '#5b7794', strong: '#2e4057', bright: '#f8fbff', deep: '#16243a' },
    wash: { light: '#b9dbff', dark: '#274562' },
  },
  wine: {
    sky: ['#93385d', '#360e20'],
    tones: { main: '#f2a9b4', strong: '#c45c7a', bright: '#ffe3dc', deep: '#1f0712' },
    wash: { light: '#ffc4d9', dark: '#672b44' },
  },
} as const satisfies Record<string, Palette>

export type PaletteName = keyof typeof palettes
