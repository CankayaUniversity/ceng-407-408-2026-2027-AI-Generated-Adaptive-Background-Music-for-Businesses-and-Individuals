import { HeartIcon } from '@heroicons/react/24/outline'
import { HeartIcon as LikedIcon } from '@heroicons/react/24/solid'
import type { SVGProps } from 'react'

import styles from './like-icon.module.css'

export function LikeIcon(picture: SVGProps<SVGSVGElement>) {
  return (
    <svg {...picture}>
      <g className={styles.empty}>
        <HeartIcon />
      </g>

      <g className={styles.full}>
        <LikedIcon />
      </g>
    </svg>
  )
}
