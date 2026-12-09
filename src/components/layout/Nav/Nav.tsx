import Link from 'next/link'
import type { SiteSettings } from '@/sanity/types'
import { SanityImage } from '@/components/media/SanityImage'
import { MenuButton } from '@/components/layout/Menu/MenuButton'
import styles from '@/components/layout/Nav/Nav.module.scss'

/** Logo top left, Menu button top right. The links themselves live in MenuPanel. */
export function Nav({ settings }: { settings: SiteSettings | null }) {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logo} data-nav-logo aria-label={`${settings?.name ?? 'Home'} — home`}>
        <SanityImage image={settings?.logo} width={60} height={60} alt="" priority />
      </Link>
      <div className={styles.menu} data-nav-menu>
        <MenuButton />
      </div>
    </header>
  )
}
