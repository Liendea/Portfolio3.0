'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { MENU_MS, PANEL_QUERY } from '@/components/layout/Menu/menuConfig'

type MenuContextValue = {
  open: boolean
  /** Side panel with the scaled site (desktop) rather than a full-screen menu */
  isPanel: boolean
  /** The site sits in its scaled frame: from opening until the close animation has finished */
  framed: boolean
  openMenu: () => void
  closeMenu: () => void
}

const MenuContext = createContext<MenuContextValue | null>(null)

function subscribe(onChange: () => void) {
  const query = window.matchMedia(PANEL_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
const getIsPanel = () => window.matchMedia(PANEL_QUERY).matches
const getIsPanelOnServer = () => false

/**
 * Menu state for the whole site. Lives in the (site) layout, so it survives client-side
 * navigation: the side panel stays open until it is closed (Close button or Escape).
 */
export function MenuProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const closeTimer = useRef<number | undefined>(undefined)
  const isPanel = useSyncExternalStore(subscribe, getIsPanel, getIsPanelOnServer)

  const openMenu = useCallback(() => {
    window.clearTimeout(closeTimer.current)
    setClosing(false)
    setOpen(true)
  }, [])

  // Keep the frame until the site has scaled back up, then hand it back to normal flow
  const closeMenu = useCallback(() => {
    setOpen(false)
    setClosing(true)
    window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => setClosing(false), MENU_MS + 50)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, closeMenu])

  useEffect(() => () => window.clearTimeout(closeTimer.current), [])

  const value = useMemo(
    () => ({ open, isPanel, framed: isPanel && (open || closing), openMenu, closeMenu }),
    [open, isPanel, closing, openMenu, closeMenu],
  )
  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>
}

export function useMenu() {
  const value = useContext(MenuContext)
  if (!value) throw new Error('useMenu must be used inside <MenuProvider>')
  return value
}
