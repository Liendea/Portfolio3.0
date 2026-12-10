'use client'

import { useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import styles from '@/components/sections/about/about.module.scss'

gsap.registerPlugin(ScrollTrigger, useGSAP)

/**
 * The story split into words. Every word starts faint and turns to full ink as you scroll,
 * one after another (scrubbed to the scroll position). Reduced motion: plain text.
 */
export function ScrollyStory({ paragraphs }: { paragraphs: string[] }) {
  const root = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      if (!root.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      gsap.fromTo(
        '[data-word]',
        { opacity: 0.18 },
        {
          opacity: 1,
          ease: 'none',
          stagger: 0.1,
          scrollTrigger: { trigger: root.current, start: 'top 75%', end: 'bottom 50%', scrub: true },
        },
      )
    },
    { scope: root },
  )

  return (
    <div ref={root} className={styles.storyText}>
      {paragraphs.map((paragraph, p) => (
        <p key={p}>
          {paragraph
            .split(/\s+/)
            .filter(Boolean)
            .map((word, w) => (
              <span key={w} data-word>
                {word}{' '}
              </span>
            ))}
        </p>
      ))}
    </div>
  )
}
