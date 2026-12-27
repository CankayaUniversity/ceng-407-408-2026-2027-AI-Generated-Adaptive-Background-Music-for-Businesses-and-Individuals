import { createMovingIcon } from './create-moving-icon'

export const MovingBell = createMovingIcon(
  [
    {
      path: 'M12 3.8a5.5 5.5 0 0 0-5.5 5.5c0 4.7-1.9 6.2-1.9 7.3h14.8c0-1.1-1.9-2.6-1.9-7.3A5.5 5.5 0 0 0 12 3.8Z',
      hover: 'rotate(13deg)',
      origin: '12px 3px',
      isFilled: true,
    },
    {
      path: 'M9.9 19.3a2.2 2.2 0 0 0 4.2 0',
      hover: 'translateX(-2.5px) rotate(-8deg)',
      origin: '12px 3px',
      wait: 30,
    },
  ],
  'return',
)

export const MovingSearch = createMovingIcon([
  {
    path: 'M10.8 4.2a6.6 6.6 0 1 1 0 13.2 6.6 6.6 0 0 1 0-13.2ZM15.6 15.6l4.4 4.4',
    hover: 'translate(-1px, -1px) rotate(-14deg) scale(1.08)',
  },
])

export const MovingSettings = createMovingIcon([
  { path: 'M4 7.5h16M4 16.5h16' },
  {
    path: 'M9 5.2a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6Z',
    hover: 'translateX(6px)',
    isFilled: true,
  },
  {
    path: 'M15 14.2a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6Z',
    hover: 'translateX(-6px)',
    isFilled: true,
    wait: 40,
  },
])

export const MovingLogin = createMovingIcon([
  { path: 'M13 4.5h3.8a2.2 2.2 0 0 1 2.2 2.2v10.6a2.2 2.2 0 0 1-2.2 2.2H13' },
  { path: 'M4.5 12h9.3M10.4 8.5l3.5 3.5-3.5 3.5', hover: 'translateX(2px)' },
])

export const MovingLogout = createMovingIcon([
  { path: 'M11 4.5H7.2A2.2 2.2 0 0 0 5 6.7v10.6a2.2 2.2 0 0 0 2.2 2.2H11' },
  { path: 'M10.2 12h9.3M16 8.5l3.5 3.5-3.5 3.5', hover: 'translateX(2px)' },
])

export const MovingShield = createMovingIcon([
  {
    path: 'M12 3.8 5.2 6.4v4.9c0 4.3 2.8 7.4 6.8 8.9 4-1.5 6.8-4.6 6.8-8.9V6.4Z',
    isFilled: true,
  },
  { path: 'm9.1 12 2 2 3.9-4', hover: 'scale(1.25) rotate(-6deg)' },
])

export const MovingPlus = createMovingIcon([
  { path: 'M12 5.2v13.6M5.2 12h13.6', hover: 'rotate(90deg)' },
])

export const MovingClose = createMovingIcon([
  { path: 'm6.8 6.8 10.4 10.4M17.2 6.8 6.8 17.2', hover: 'rotate(90deg)' },
])
