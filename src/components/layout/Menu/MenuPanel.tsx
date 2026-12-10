'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { Link as NavItem } from '@/sanity/types'
import { useMenu } from '@/components/layout/Menu/MenuProvider'
import { ThemeToggle } from '@/components/layout/Menu/ThemeToggle'
import { ArrowIcon } from '@/components/ui/ArrowIcon/ArrowIcon'
import styles from '@/components/layout/Menu/Menu.module.scss'

type Props = {
  items: NavItem[]
  email?: string
  socials?: NavItem[]
}

const HOME: NavItem = { label: 'Home', url: '/' }
const isExternal = (url: string) => /^https?:\/\//.test(url)

function isActive(url: string, pathname: string) {
  if (url === '/') return pathname === '/'
  return pathname === url || pathname.startsWith(`${url}/`)
}

/**
 * The menu: a white panel on the right with the scaled site beside it (desktop), or a
 * full-screen sheet (below 1200px). Not a modal on desktop — the site next to it stays
 * scrollable and clickable — so it is a plain landmark, inert while closed.
 */
export function MenuPanel({ items, email, socials = [] }: Props) {
  const { open, isPanel, closeMenu } = useMenu()
  const pathname = usePathname()
  const closeButton = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  // External links (LinkedIn etc.) live under Socials; the big links are the site's pages
  const pages = items.filter((i) => !isExternal(i.url))
  const links = pages.some((i) => i.url === '/') ? pages : [HOME, ...pages]

  // Focus moves into the panel when it opens and back to the Menu button when it closes
  useEffect(() => {
    if (open) {
      closeButton.current?.focus({ preventScroll: true })
      return
    }
    if (panel.current?.contains(document.activeElement)) {
      document.querySelector<HTMLElement>('[data-menu-toggle]')?.focus({ preventScroll: true })
    }
  }, [open])

  // The full-screen menu covers the page, so it closes when a link is followed
  const onNavigate = () => {
    if (!isPanel) closeMenu()
  }

  return (
    <div ref={panel} id="site-menu" className={styles.panel} data-open={open || undefined} inert={!open}>
      <div className={styles.panelTop}>
        <ThemeToggle className={styles.panelToggle} />
        <button ref={closeButton} type="button" className={styles.close} onClick={closeMenu}>
          Close
          <svg className={styles.closeIcon} viewBox="0 0 18 18" aria-hidden>
            <path d="M2 2L16 16M16 2L2 16" />
          </svg>
        </button>
      </div>

      <nav aria-label="Main">
        <ul className={styles.links}>
          {links.map((item, i) => (
            <li key={item._key ?? item.url} className={styles.item} style={{ '--i': i } as React.CSSProperties}>
              <Link
                href={item.url}
                className={styles.link}
                data-active={isActive(item.url, pathname) || undefined}
                aria-current={isActive(item.url, pathname) ? 'page' : undefined}
                onClick={onNavigate}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className={styles.footer}>
        <div>
          <p className={styles.label}>Socials</p>
          <ul>
            {socials.map((s) => (
              <li key={s._key ?? s.url}>
                <a href={s.url} target="_blank" rel="noreferrer" className={styles.footerLink}>
                  {s.label}
                  <ArrowIcon />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className={styles.label}>Contact</p>
          <ul>
            {email && (
              <li>
                <a href={`mailto:${email}`} className={styles.footerLink}>
                  {email}
                  <ArrowIcon />
                </a>
              </li>
            )}
            <li>
              <Link href="/contact" onClick={onNavigate} className={styles.footerLink}>
                Contact form
                <ArrowIcon />
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
