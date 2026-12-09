'use client'

import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useMenu } from '@/components/layout/Menu/MenuProvider'
import { FRAME_PAD, MENU_MS } from '@/components/layout/Menu/menuConfig'
import styles from '@/components/layout/Menu/Menu.module.scss'

gsap.registerPlugin(ScrollTrigger)

/**
 * Wraps the whole site (nav, page, footer). While the side menu is open the site is
 * scaled down into a rounded frame on the left — the same layout, only smaller — and
 * stays scrollable.
 *
 * How: the window keeps scrolling as usual (so every ScrollTrigger keeps working). The
 * site is lifted into a fixed element and moved by JS with translate(-scrollY × scale)
 * + scale(); a spacer keeps the page's scroll height. Rounded corners come from a fixed
 * mask (a transparent box with a huge white shadow), so nothing is clipped.
 * During a ScrollTrigger refresh the site drops back into normal flow so measurements
 * are the unscaled ones.
 */
export function SiteFrame({ children }: { children: React.ReactNode }) {
  const { open, isPanel, framed } = useMenu()
  const shell = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const spacer = useRef<HTMLDivElement>(null)
  const height = useRef(0)
  const scale = useRef(1) // target scale while open, 1 otherwise
  const scaled = open && isPanel

  /**
   * While scaled, the frame shows more of the page than a screen's worth, so the last
   * stretch of a normal scroll would reveal empty space under the footer. The scroll
   * length is shortened by that amount (spacer) and the offset capped, so the footer
   * ends exactly at the frame's bottom edge.
   */
  const sync = useCallback(() => {
    const el = frame.current
    const space = spacer.current
    if (!el || !space || !('framed' in el.dataset)) return
    const extra = scale.current < 1 ? (window.innerHeight - FRAME_PAD * 2) / scale.current - window.innerHeight : 0
    space.style.height = `${Math.max(window.innerHeight, height.current - extra)}px`
    const maxOffset = Math.max(0, height.current - window.innerHeight - extra)
    el.style.setProperty('--scroll-y', String(Math.min(window.scrollY, maxOffset)))
  }, [])

  // Track the site's height while it is in normal flow (needed before lifting it out)
  useEffect(() => {
    const el = frame.current
    if (!el) return
    const observer = new ResizeObserver(() => {
      height.current = el.offsetHeight
      sync()
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [sync])

  // Lift the site out of / back into normal flow. Order matters: the document must
  // never get shorter, or the browser clamps the scroll position.
  useLayoutEffect(() => {
    const el = frame.current
    const space = spacer.current
    if (!el || !space || !framed) return

    const lift = () => {
      height.current = el.offsetHeight
      el.style.setProperty('--frame-width', `${document.body.clientWidth}px`)
      space.style.height = `${height.current}px`
      el.dataset.framed = ''
      sync()
    }
    const drop = () => {
      delete el.dataset.framed
      space.style.height = ''
    }

    lift()
    window.addEventListener('scroll', sync, { passive: true })
    ScrollTrigger.addEventListener('refreshInit', drop)
    ScrollTrigger.addEventListener('refresh', lift)
    return () => {
      window.removeEventListener('scroll', sync)
      ScrollTrigger.removeEventListener('refreshInit', drop)
      ScrollTrigger.removeEventListener('refresh', lift)
      drop()
    }
  }, [framed, sync])

  // Scale targets. Setting them animates (registered custom properties, see globals);
  // removing them animates back to 1 / 0.
  useLayoutEffect(() => {
    const root = shell.current
    const el = frame.current
    if (!root || !el || !scaled) return

    const apply = () => {
      const viewport = document.documentElement.clientWidth
      // The site's unscaled width — measured on body, as the lifted frame keeps its old width until updated here
      const width = document.body.clientWidth || viewport
      el.style.setProperty('--frame-width', `${width}px`)
      // The panel's real width (--menu-width is a clamp of 20vw); it only translates, so it measures the same closed
      const menuWidth = document.getElementById('site-menu')?.offsetWidth ?? viewport * 0.25
      scale.current = (viewport - FRAME_PAD * 3 - menuWidth) / width
      root.style.setProperty('--site-scale', String(scale.current))
      root.style.setProperty('--frame-pad', `${FRAME_PAD}px`)
      root.style.setProperty('--frame-radius', '20px')
      root.style.setProperty('--mask-right', `${FRAME_PAD * 2 + menuWidth}px`)
      sync()
    }
    apply()
    window.addEventListener('resize', apply)
    return () => {
      window.removeEventListener('resize', apply)
      scale.current = 1
      sync()
      for (const prop of ['--site-scale', '--frame-pad', '--frame-radius', '--mask-right']) root.style.removeProperty(prop)
    }
  }, [scaled, sync])

  return (
    <div ref={shell} className={styles.shell} style={{ '--menu-ms': `${MENU_MS}ms` } as React.CSSProperties}>
      {/* Behind the full-screen menu the page is inert; beside the side panel it stays usable */}
      <div ref={frame} className={styles.frame} inert={open && !isPanel}>
        {children}
      </div>
      <div ref={spacer} aria-hidden />
      <div className={styles.mask} aria-hidden />
    </div>
  )
}
