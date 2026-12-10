'use client'

import { useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import type { Testimonial } from '@/sanity/types'
import { TestimonialAttribution } from '@/components/ui/Testimonial/TestimonialAttribution'
import { useMenu } from '@/components/layout/Menu/MenuProvider'
import styles from '@/components/sections/home/Testimonials/Testimonials.module.scss'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Testimonials (variant A), last on the home page.
 * Desktop: the section pins and each scroll step swaps to the next quote (snaps between them).
 * Mobile and reduced motion: a horizontal swipe carousel with scroll snapping.
 */
export function Testimonials({ items }: { items: Testimonial[] }) {
  const root = useRef<HTMLElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const count = items.length
  // While the menu is open the site sits in a transformed (scaled) frame, where a fixed pin
  // can't work — the pin switches to a transform there, same as the hero
  const { framed } = useMenu()

  useGSAP(
    (_context, contextSafe) => {
      const slides = gsap.utils.toArray<HTMLElement>('[data-slide]')
      if (!root.current || !pin.current || !contextSafe || slides.length < 2) return
      const pinType = framed ? 'transform' : 'fixed'
      let mm: gsap.MatchMedia | null = null

      // Next frame: SiteFrame lifts/drops the site after this effect, measure after that
      const build = contextSafe(() => {
        mm = gsap.matchMedia()
        mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
          const steps = slides.length - 1
          gsap.set(slides.slice(1), { autoAlpha: 0, y: 24 })

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: root.current,
              pin: pin.current,
              pinType,
              start: 'center center', // pins with the section centred, so it needs no full-screen height
              end: `+=${steps * 100}%`,
              scrub: 0.5,
              snap: {
                snapTo: 1 / steps,
                duration: 0.4,
                ease: 'power2.inOut',
              },
              onUpdate: (self) => setActive(Math.round(self.progress * steps)),
              // Measure after the hero: its pin is created later (when the intro finishes) and its
              // spacer pushes this section down — measured first, the pin started right after the hero
              refreshPriority: -1,
            },
          })

          // Step i → i+1: the current quote fades up and out, then the next fades up and in
          slides.slice(1).forEach((next, i) => {
            tl.to(slides[i], { autoAlpha: 0, y: -24, duration: 0.3, ease: 'power2.in' }, i + 0.2).to(
              next,
              { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power2.out' },
              i + 0.5,
            )
          })
          tl.set({}, {}, steps) // each step is one unit long, so snapping lands on whole quotes

          return () => setActive(0)
        })
      })
      const id = requestAnimationFrame(build)
      return () => {
        cancelAnimationFrame(id)
        mm?.revert()
      }
    },
    { scope: root, dependencies: [count, framed], revertOnUpdate: true },
  )

  // Mobile carousel: the counter and progress follow the swipe position
  const onScroll = () => {
    const el = track.current
    const first = el?.firstElementChild
    if (!el || !(first instanceof HTMLElement)) return
    const step = first.offsetWidth + parseFloat(getComputedStyle(el).columnGap || '0')
    setActive(Math.min(count - 1, Math.round(el.scrollLeft / step)))
  }

  if (!count) return null

  return (
    <section ref={root} className={styles.section} aria-label="Testimonials">
      <div ref={pin} className={styles.pin} data-pinned={count > 1 || undefined}>
        <header className={styles.header}>
          <h2 className={styles.label}>What people say</h2>
          {count > 1 && (
            <p className={styles.label} aria-hidden>
              {pad(active + 1)} / {pad(count)}
            </p>
          )}
        </header>

        <div ref={track} className={styles.track} onScroll={onScroll}>
          {items.map((t) => (
            <figure key={t._id} className={styles.slide} data-slide>
              <blockquote className={styles.quote}>“{t.quote}”</blockquote>
              <TestimonialAttribution testimonial={t} />
            </figure>
          ))}
        </div>

        {count > 1 && (
          <div className={styles.progress} aria-hidden>
            {items.map((t, i) => (
              <span key={t._id} className={styles.segment} data-active={i <= active || undefined} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
