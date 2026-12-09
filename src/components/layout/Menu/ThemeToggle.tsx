'use client'

import { useSyncExternalStore } from 'react'
import { getTheme, setTheme, subscribeTheme } from '@/components/layout/Menu/theme'
import styles from '@/components/layout/Menu/ThemeToggle.module.scss'

type Props = { className?: string }

/**
 * Light / dark switch: a pill with a sun and a moon, the knob sits behind the active one.
 * Colours come from the parent through --toggle-fg / --toggle-line / --toggle-bg / --toggle-contrast.
 */
export function ThemeToggle({ className }: Props) {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => 'light' as const)
  const dark = theme === 'dark'

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      className={className ? `${styles.toggle} ${className}` : styles.toggle}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
    >
      <span className={styles.knob} aria-hidden />
      <svg className={styles.icon} data-active={!dark || undefined} viewBox="0 0 24 24" aria-hidden>
        <circle cx="12" cy="12" r="4.2" />
        <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
      </svg>
      <svg className={styles.icon} data-active={dark || undefined} viewBox="0 0 24 24" aria-hidden>
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
      </svg>
    </button>
  )
}
