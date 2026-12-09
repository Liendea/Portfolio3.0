'use client'

import { useEffect, useRef } from 'react'
import { urlFor } from '@/sanity/lib/image'
import type { SanityVideo as SanityVideoType } from '@/sanity/types'

type Props = { video: SanityVideoType; className?: string }

/**
 * Silent looping video from Sanity. Plays only while on screen, and never
 * auto-plays for visitors who prefer reduced motion (they see the poster).
 */
export function SanityVideo({ video, className }: Props) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {})
        else el.pause()
      },
      { rootMargin: '200px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  if (!video.url) return null
  const dims = video.poster?.asset?.metadata?.dimensions

  return (
    <video
      ref={ref}
      className={className}
      src={video.url}
      poster={video.poster?.asset ? urlFor(video.poster).width(1600).url() : undefined}
      // Reserve space from the poster's size to avoid layout shift (defaults to 16:10).
      width={dims?.width ?? 1600}
      height={dims?.height ?? 1000}
      muted
      loop
      playsInline
      preload="none"
      aria-label={video.alt || undefined}
      aria-hidden={video.alt ? undefined : true}
    />
  )
}
