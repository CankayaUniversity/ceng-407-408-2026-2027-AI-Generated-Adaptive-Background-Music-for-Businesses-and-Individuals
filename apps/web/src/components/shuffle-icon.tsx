import type { SVGProps } from 'react'

export function ShuffleIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 7.2h2.5c1.4 0 2.7.7 3.4 1.9l4 5.8a4.1 4.1 0 0 0 3.4 1.9H20M17.5 14.3l2.5 2.5-2.5 2.5" />

      <path d="M4 16.8h2.5c1.4 0 2.7-.7 3.4-1.9M13.9 9.1a4.1 4.1 0 0 1 3.4-1.9H20M17.5 4.7 20 7.2l-2.5 2.5" />
    </svg>
  )
}
