/** Light (beige) / dark theme: data-theme on <html>, remembered in localStorage. */
export type Theme = 'light' | 'dark'

export const THEME_KEY = 'theme'
const EVENT = 'themechange'

/** Runs in <head> before first paint (see app/layout.tsx), so a dark visit never flashes beige. */
export const THEME_INIT_SCRIPT = `try{if(localStorage.getItem('${THEME_KEY}')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}`

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export function setTheme(theme: Theme) {
  const apply = () => {
    const root = document.documentElement
    if (theme === 'dark') root.dataset.theme = 'dark'
    else delete root.dataset.theme
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      // private mode etc. — the choice just isn't remembered
    }
    window.dispatchEvent(new Event(EVENT))
  }

  // Cross-fade the whole page (photos, canvases and the 3D logo included) with a view
  // transition, 1 s (duration in globals.scss). Browsers without it, or visitors who prefer reduced motion, get an instant swap.
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduce || typeof document.startViewTransition !== 'function') apply()
  else document.startViewTransition(apply)
}

export function subscribeTheme(onChange: () => void) {
  window.addEventListener(EVENT, onChange)
  return () => window.removeEventListener(EVENT, onChange)
}
