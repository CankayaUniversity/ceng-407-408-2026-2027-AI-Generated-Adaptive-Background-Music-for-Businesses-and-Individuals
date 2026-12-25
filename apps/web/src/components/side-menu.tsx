import type { ReactNode } from 'react'

import { LogoLink } from './logo-link'
import { PageLink, type MenuLink } from './page-link'
import styles from './side-menu.module.css'

type SideMenuGroup = {
  heading?: string
  links: MenuLink[]
}

type SideMenuProps = {
  label: string
  groups: SideMenuGroup[]
  lastLinks?: MenuLink[]
  children?: ReactNode
}

function Links({ links }: { links: MenuLink[] }) {
  return (
    <div className={styles.group}>
      {links.map((link) => (
        <PageLink key={link.page.href} {...link} className={styles.link} />
      ))}
    </div>
  )
}

export function SideMenu({ label, groups, lastLinks = [], children }: SideMenuProps) {
  return (
    <nav className={styles.menu} aria-label={label}>
      <div className={styles.logo}>
        <LogoLink />
      </div>

      {groups.map(({ heading, links }, place) => (
        <div key={place}>
          {heading && <h2 className={styles.heading}>{heading}</h2>}

          <Links links={links} />
        </div>
      ))}

      <div className={styles.bottom}>
        <Links links={lastLinks} />

        {children}
      </div>
    </nav>
  )
}
