'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useLayoutEffect, useRef, ViewTransition, type ReactNode } from 'react'

import styles from './page-frame.module.css'

export function PageContent({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const content = useRef<HTMLElement>(null)
  const positions = useRef(new Map<string, number>())
  const returnsTo = useRef<string>(null)

  useEffect(() => {
    const rememberReturn = () => {
      returnsTo.current = window.location.pathname
    }

    window.addEventListener('popstate', rememberReturn)

    return () => window.removeEventListener('popstate', rememberReturn)
  }, [])

  useLayoutEffect(() => {
    if (content.current && returnsTo.current === pathname) {
      content.current.scrollTop = positions.current.get(pathname) ?? 0
    }

    returnsTo.current = null
  }, [pathname])

  return (
    <ViewTransition key={pathname} default="none" enter="page" exit="page">
      <main
        ref={content}
        id="content"
        className={styles.main}
        onScroll={(event) => positions.current.set(pathname, event.currentTarget.scrollTop)}
      >
        <div className={styles.content}>{children}</div>
      </main>
    </ViewTransition>
  )
}
