import { useId, type ReactNode } from 'react'

import { PageLink, type MenuLink } from './page-link'
import styles from './side-menu.module.css'

type SideMenuGroup = {
  heading?: string
  links: MenuLink[]
}

type SideMenuProps = {
  label: string
  groups: SideMenuGroup[]
  children?: ReactNode
}

export function SideMenu({ label, groups, children }: SideMenuProps) {
  const marker = useId()

  return (
    <div className={styles.side}>
      <nav className={styles.menu} aria-label={label}>
        {groups.map(({ heading, links }, place) => (
          <div key={place} className={styles.group}>
            {heading && <h2 className={styles.heading}>{heading}</h2>}

            {links.map((link) => (
              <PageLink key={link.page.href} {...link} className={styles.link} marker={marker} />
            ))}
          </div>
        ))}
      </nav>

      {children}
    </div>
  )
}
