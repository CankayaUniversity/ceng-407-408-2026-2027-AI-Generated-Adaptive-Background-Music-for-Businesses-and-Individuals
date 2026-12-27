import { createMovingIcon } from './create-moving-icon'

export const MovingHome = createMovingIcon([
  {
    path: 'M5.8 9.8V18a1.8 1.8 0 0 0 1.8 1.8h8.8a1.8 1.8 0 0 0 1.8-1.8V9.8',
    isFilled: true,
  },
  { path: 'M3.6 11.5 12 4l8.4 7.5', hover: 'translateY(-2px)' },
  {
    path: 'M10 19.6v-4.3a1.2 1.2 0 0 1 1.2-1.2h1.6a1.2 1.2 0 0 1 1.2 1.2v4.3',
    hover: 'scaleX(0.55)',
    origin: '10px 19px',
    wait: 60,
  },
])

export const MovingCompass = createMovingIcon([
  { path: 'M12 3.6a8.4 8.4 0 1 1 0 16.8 8.4 8.4 0 0 1 0-16.8Z', isFilled: true },
  { path: 'm15.7 8.3-2.2 5.2-5.2 2.2 2.2-5.2Z', hover: 'rotate(135deg)' },
])

export const MovingNote = createMovingIcon([
  {
    path: 'M8.6 17.6a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 0 1 4.8 0ZM16 15.8a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 0 1 4.8 0ZM8.6 17.6V8L16 6.2v9.6',
    hover: 'rotate(-10deg)',
    origin: '10px 18px',
    isFilled: true,
  },
  {
    path: 'M19.7 1.9c.2 1.5.9 2.2 2.4 2.4-1.5.2-2.2.9-2.4 2.4-.2-1.5-.9-2.2-2.4-2.4 1.5-.2 2.2-.9 2.4-2.4Z',
    hover: 'rotate(90deg) scale(1.35)',
    origin: '19.7px 4.3px',
    wait: 80,
  },
])

export const MovingMood = createMovingIcon([
  {
    path: 'M4 8.2V6.4A2.4 2.4 0 0 1 6.4 4h1.8M15.8 4h1.8A2.4 2.4 0 0 1 20 6.4v1.8M20 15.8v1.8a2.4 2.4 0 0 1-2.4 2.4h-1.8M8.2 20H6.4A2.4 2.4 0 0 1 4 17.6v-1.8',
    hover: 'scale(1.14)',
  },
  { path: 'M9.2 9.6v1M14.8 9.6v1', hover: 'scaleY(0.2)', origin: '12px 10.1px' },
  {
    path: 'M8.4 13.6a4.4 4.4 0 0 0 7.2 0',
    hover: 'scale(1.2)',
    origin: '12px 13.6px',
    wait: 60,
  },
])

export const MovingLibrary = createMovingIcon([
  { path: 'M8 4.2h8', hover: 'translateY(-1.8px)', wait: 80 },
  { path: 'M6 7.4h12', hover: 'translateY(-1px)', wait: 40 },
  {
    path: 'M4 12.8a2.2 2.2 0 0 1 2.2-2.2h11.6a2.2 2.2 0 0 1 2.2 2.2v4.9a2.2 2.2 0 0 1-2.2 2.2H6.2A2.2 2.2 0 0 1 4 17.7Z',
    isFilled: true,
  },
  {
    path: 'M12.6 17a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 0 1 2.6 0Zm0 0v-3.5l1.8.7',
    hover: 'rotate(-14deg) scale(1.15)',
    origin: '11.3px 17px',
  },
])

export const MovingClock = createMovingIcon([
  { path: 'M12 3.6a8.4 8.4 0 1 1 0 16.8 8.4 8.4 0 0 1 0-16.8Z', isFilled: true },
  { path: 'M12 12V7.2', hover: 'rotate(-360deg)' },
  { path: 'M12 12l3.2 1.9', hover: 'rotate(-60deg)' },
])

export const MovingHelp = createMovingIcon([
  { path: 'M12 3.6a8.4 8.4 0 1 1 0 16.8 8.4 8.4 0 0 1 0-16.8Z', isFilled: true },
  {
    path: 'M9.5 9.5a2.6 2.6 0 1 1 3.9 2.25c-.9.5-1.4 1-1.4 1.85',
    hover: 'rotate(16deg)',
    origin: '12px 16px',
  },
  { path: 'M12 16.5v.01', hover: 'translateY(-1.5px)', wait: 60 },
])

export const MovingPerson = createMovingIcon([
  {
    path: 'M12 4.4a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2Z',
    hover: 'translateY(-1.5px) rotate(10deg)',
    isFilled: true,
  },
  { path: 'M4.8 19.6c.6-3.3 3.4-5 7.2-5s6.6 1.7 7.2 5Z', isFilled: true },
])
