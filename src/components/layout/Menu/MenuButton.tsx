'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useMenu } from '@/components/layout/Menu/MenuProvider'
import { ThemeToggle } from '@/components/layout/Menu/ThemeToggle'
import styles from '@/components/layout/Menu/Menu.module.scss'

/** Scroll distance before the bar starts hiding on the way down */
const TOP_ZONE = 120
/** Ignore tiny scroll jitters when deciding the direction */
const THRESHOLD = 6

/**
 * Fixed top right: a light/dark switch (sun / moon) and a circle with three dots that opens
 * the menu. Both sit on a translucent, blurred fill so they read over any background.
 * Slides away while scrolling down and comes back on any scroll up. White over anything
 * marked data-nav-theme="dark" (hero photo, dark project heroes), the text colour otherwise.
 * Hidden while the menu is open — the panel has Close.
 */
export function MenuButton() {
  const { open, framed, openMenu } = useMenu()
  const pathname = usePathname()
  const bar = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  const [onDark, setOnDark] = useState(false)

  useEffect(() => {
    let lastY = window.scrollY
    let frame = 0
    let settle = 0

    // What is under the bar's centre? Walk down the stack (skipping the bar and unmarked
    // overlays such as the hero wordmark): the first marked area decides.
    const readTone = () => {
      frame = 0
      const el = bar.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const marked = document
        .elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        .filter((node) => !el.contains(node))
        .map((node) => node.closest('[data-nav-theme]'))
        .find(Boolean)
      setOnDark(marked?.getAttribute('data-nav-theme') === 'dark')
    }

    const onScroll = () => {
      const y = window.scrollY
      if (y < TOP_ZONE) setVisible(true)
      else if (y > lastY + THRESHOLD) setVisible(false)
      else if (y < lastY - THRESHOLD) setVisible(true)
      if (Math.abs(y - lastY) > THRESHOLD || y < TOP_ZONE) lastY = y
      if (!frame) frame = requestAnimationFrame(readTone)
      // Scrubbed animations (the hero photo) keep moving after the scroll stops: read again
      window.clearTimeout(settle)
      settle = window.setTimeout(readTone, 800)
    }

    readTone()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(frame)
      window.clearTimeout(settle)
    }
  }, [pathname])

  // Also hidden until the scaled site is back in normal flow after closing
  const hidden = open || framed

  return (
    <div
      ref={bar}
      className={styles.bar}
      data-menu-bar
      data-hidden={hidden || undefined}
      data-away={(!visible && !hidden) || undefined}
      data-tone={onDark ? 'dark' : undefined}
    >
      <ThemeToggle className={styles.barToggle} />

      <button
        type="button"
        className={styles.dots}
        data-menu-toggle
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={openMenu}
      >
        <svg viewBox="0 0 20 4" aria-hidden>
          <circle cx="2" cy="2" r="1.6" />
          <circle cx="10" cy="2" r="1.6" />
          <circle cx="18" cy="2" r="1.6" />
        </svg>
      </button>
    </div>
  )
}
