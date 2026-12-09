'use client'

import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import { usePathname } from 'next/navigation'
import { useMenu } from '@/components/layout/Menu/MenuProvider'
import { getTheme, setTheme, subscribeTheme, type Theme } from '@/components/layout/Menu/theme'
import styles from '@/components/layout/Menu/Menu.module.scss'

/** Scroll distance before the bar starts hiding on the way down */
const TOP_ZONE = 120
/** Ignore tiny scroll jitters when deciding the direction */
const THRESHOLD = 6

const THEMES: { id: Theme; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
]

/**
 * Fixed top right: an outlined "Settings" pill with a dropdown (light / dark theme) and an
 * outlined circle with three dots that opens the menu.
 * Slides away while scrolling down and comes back on any scroll up. White over anything
 * marked data-nav-theme="dark" (hero photo, dark project heroes), the text colour otherwise.
 * Hidden while the menu is open — the panel has Close.
 */
export function MenuButton() {
  const { open, framed, openMenu } = useMenu()
  const pathname = usePathname()
  const bar = useRef<HTMLDivElement>(null)
  const settings = useRef<HTMLDivElement>(null)
  const listId = useId()
  const [visible, setVisible] = useState(true)
  const [onDark, setOnDark] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => 'light' as const)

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
      else if (y > lastY + THRESHOLD) {
        setVisible(false)
        setSettingsOpen(false)
      } else if (y < lastY - THRESHOLD) setVisible(true)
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

  // Dropdown: closes on a click outside or Escape
  useEffect(() => {
    if (!settingsOpen) return
    const onPointerDown = (e: PointerEvent) => {
      if (!settings.current?.contains(e.target as Node)) setSettingsOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [settingsOpen])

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
      <div ref={settings} className={styles.settings}>
        <button
          type="button"
          className={styles.settingsToggle}
          aria-expanded={settingsOpen}
          aria-controls={listId}
          onClick={() => setSettingsOpen((v) => !v)}
        >
          Settings
          <svg className={styles.caret} viewBox="0 0 10 6" aria-hidden>
            <path d="M0 0h10L5 6z" />
          </svg>
        </button>
        <div id={listId} className={styles.dropdown} data-open={settingsOpen || undefined} inert={!settingsOpen}>
          <p className={styles.dropdownLabel}>Theme</p>
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              className={styles.dropdownItem}
              aria-pressed={theme === t.id}
              onClick={() => {
                setTheme(t.id)
                setSettingsOpen(false)
              }}
            >
              <span className={styles.radio} aria-hidden />
              {t.label}
            </button>
          ))}
        </div>
      </div>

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
