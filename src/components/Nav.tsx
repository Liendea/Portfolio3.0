import Link from 'next/link'
import type { SiteSettings } from '@/sanity/types'
import { SanityImage } from '@/components/SanityImage'
import { NavLink } from '@/components/NavLink'
import { MobileMenu } from '@/components/MobileMenu'
import styles from '@/components/Nav.module.scss'

export function Nav({ settings }: { settings: SiteSettings | null }) {
  const items = settings?.navItems ?? []
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logo} data-nav-logo aria-label={`${settings?.name ?? 'Home'} — home`}>
        <SanityImage image={settings?.logo} width={60} height={60} alt="" priority />
      </Link>
      <nav aria-label="Main" className={styles.menu} data-nav-menu>
        <ul className={styles.links}>
          {items.map((item) => (
            <li key={item._key ?? item.url}>
              <NavLink item={item} />
            </li>
          ))}
        </ul>
        <MobileMenu items={items} />
      </nav>
    </header>
  )
}
