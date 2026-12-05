'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import type { Link as NavItem } from '@/sanity/types'
import { NavLink } from '@/components/NavLink'
import styles from '@/components/MobileMenu.module.scss'

/**
 * Hamburger + full-screen menu for small screens (hidden from tablet up, where the
 * inline links show). Built on a modal <dialog>: focus is trapped inside, Escape closes
 * it and the page behind is inert, without extra code. Closes on navigation.
 */
export function MobileMenu({ items }: { items: NavItem[] }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const pathname = usePathname()

  useEffect(() => {
    dialog.current?.close()
  }, [pathname])

  if (items.length === 0) return null

  return (
    <>
      <button
        ref={toggle}
        type="button"
        className={styles.toggle}
        aria-label="Open menu"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <span aria-hidden />
        <span aria-hidden />
      </button>

      <dialog ref={dialog} className={styles.dialog} aria-label="Menu" onClose={() => toggle.current?.focus()}>
        <button type="button" className={styles.close} onClick={() => dialog.current?.close()}>
          Close
        </button>
        <nav aria-label="Main">
          <ul className={styles.links}>
            {items.map((item, i) => (
              <li key={item._key ?? item.url} className={styles.item} style={{ '--i': i } as React.CSSProperties}>
                {/* Closes on click too, so a link to the current page still dismisses the menu */}
                <span onClick={() => dialog.current?.close()}>
                  <NavLink item={item} />
                </span>
              </li>
            ))}
          </ul>
        </nav>
      </dialog>
    </>
  )
}
