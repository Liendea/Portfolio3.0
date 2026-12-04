'use client'

import { useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { SanityImage } from '@/components/SanityImage'
import type { SanityImage as SanityImageType } from '@/sanity/types'
import styles from '@/components/Hero.module.scss'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const LOGO_SIZE = 280
const INTRO_DONE_KEY = 'intro-done'
const SCROLL_KEYS = new Set([' ', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'])

/** Blocks wheel, touch and keyboard scrolling until the returned function is called. */
function lockScroll() {
  const root = document.documentElement
  const prevent = (e: Event) => e.preventDefault()
  const preventKeys = (e: KeyboardEvent) => {
    if (SCROLL_KEYS.has(e.key)) e.preventDefault()
  }
  root.style.overflow = 'hidden'
  window.addEventListener('wheel', prevent, { passive: false })
  window.addEventListener('touchmove', prevent, { passive: false })
  window.addEventListener('keydown', preventKeys)
  return () => {
    root.style.overflow = ''
    window.removeEventListener('wheel', prevent)
    window.removeEventListener('touchmove', prevent)
    window.removeEventListener('keydown', preventKeys)
  }
}

/** Splits text into words, each in a bottom-clipped mask, for the slide-up reveal. */
function MaskedWords({ text, attr }: { text: string; attr: string }) {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((word, i) => (
      <span key={`${word}-${i}`} className={styles.mask}>
        <span className={styles.word} {...{ [attr]: '' }}>
          {word}
        </span>
      </span>
    ))
}

type Props = {
  logo?: SanityImageType
  alt: string
  name: string
  role: string
  intro: string[]
  photo?: SanityImageType
  wordmark: string
}

/**
 * Home hero — one continuous sequence, modelled on an editorial tagline reel:
 * 1. Load: the logo fades in and grows to 280px (2s).
 * 2. Scroll (pinned, scrubbed): the logo flies up and lands on the nav logo.
 * 3. Landed: nav links fade in, scrolling locks, the title then the intro lines slide up
 *    word by word from behind masks. Scrolling unlocks when the last line is in.
 * 4. Scroll (pinned, scrubbed): a small portrait grows from the centre and pushes the
 *    title up and the intro down, holds, then expands to full bleed over the text while
 *    the wordmark slides up across the top of it.
 * Steps 1–3 run once per session; step 4 is plain scroll and reverses on the way back.
 */
export function Hero({ logo, alt, name, role, intro, photo, wordmark }: Props) {
  const section = useRef<HTMLElement>(null)
  const mover = useRef<HTMLDivElement>(null)
  const logoInner = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const sub = useRef<HTMLParagraphElement>(null)
  const photoBox = useRef<HTMLDivElement>(null)
  const photoInner = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLParagraphElement>(null)

  // Fit the wordmark to the width between the page margins (letter-spacing is in em,
  // so one measure is exact)
  useGSAP(
    () => {
      const el = mark.current
      if (!el) return
      const fit = () => {
        const cs = getComputedStyle(el)
        const available = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
        const line = el.firstElementChild as HTMLElement | null
        const width = line?.offsetWidth ?? 0
        if (width > 0) el.style.fontSize = `${(parseFloat(cs.fontSize) * available) / width}px`
      }
      fit()
      document.fonts.ready.then(fit)
      const observer = new ResizeObserver(fit)
      if (section.current) observer.observe(section.current)
      return () => observer.disconnect()
    },
    { scope: section },
  )

  useGSAP(
    (_context, contextSafe) => {
      const navLogo = document.querySelector<HTMLElement>('[data-nav-logo]')
      const navMenu = document.querySelector<HTMLElement>('[data-nav-menu]')
      const el = section.current
      if (!el || !mover.current || !logoInner.current || !title.current || !navLogo || !navMenu || !contextSafe) return
      const q = (sel: string) => Array.from(el.querySelectorAll<HTMLElement>(sel))

      const revealText = contextSafe((delay = 0) =>
        gsap
          .timeline({ delay })
          .fromTo(q('[data-hero-word]'), { y: 0, yPercent: 110 }, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.08 })
          .fromTo(q('[data-hero-sub]'), { y: 0, yPercent: 110 }, { yPercent: 0, duration: 0.8, ease: 'expo.out', stagger: 0.03 }, 0.45),
      )

      // Step 4. Sizes are functions so they re-measure on resize (invalidateOnRefresh).
      const buildPhotoTimeline = contextSafe((scrubbed: boolean) => {
        if (!photoBox.current || !photoInner.current || !title.current) return null
        const textBelow = sub.current ?? []
        const stage = () => ({ w: el.clientWidth, h: el.clientHeight })
        const small = () => {
          const h = stage().h * 0.26
          return { w: h * 0.75, h }
        }
        // How far the title and intro move apart to make room for the small photo
        const gap0 = parseFloat(getComputedStyle(title.current).marginBottom)
        const spread = () => small().h / 2 + stage().h * 0.03 - gap0

        const tl = gsap.timeline({
          paused: !scrubbed,
          scrollTrigger: scrubbed
            ? { trigger: el, start: 'top top', end: '+=250%', pin: true, scrub: 0.6, invalidateOnRefresh: true }
            : undefined,
        })
        tl.fromTo(photoBox.current, { width: 0, height: 0 }, { width: () => small().w, height: () => small().h, ease: 'power3.out', duration: 1 }, 0)
          .to(title.current, { y: () => -spread(), ease: 'power3.out', duration: 1 }, 0)
          .to(textBelow, { y: () => spread(), ease: 'power3.out', duration: 1 }, 0)
          .addLabel('small')
          .to(photoBox.current, { width: () => small().w * 1.08, height: () => small().h * 1.08, ease: 'none', duration: 0.6 })
          .to(photoBox.current, { width: () => stage().w, height: () => stage().h, ease: 'power3.inOut', duration: 1 })
          .fromTo(photoInner.current, { scale: 1.15 }, { scale: 1, ease: 'none', duration: 1.4 }, 'small+=0.6')
          .fromTo(q('[data-hero-mark]'), { y: 0, yPercent: 110 }, { yPercent: 0, ease: 'expo.out', duration: 0.6 }, 'small+=1.2')
          .to({}, { duration: 0.4 })
        return tl
      })

      // End state of the intro: logo + links in the nav
      const showNav = () => {
        gsap.set([navLogo, navMenu], { opacity: 1 })
        gsap.set(mover.current, { autoAlpha: 0 })
      }
      const restoreNav = () => gsap.set([navLogo, navMenu], { clearProps: 'opacity' })

      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (reduceMotion) {
        // CSS shows the text statically; park the photo in its small, between-the-text state
        showNav()
        buildPhotoTimeline(false)?.seek('small')
        return restoreNav
      }
      if (sessionStorage.getItem(INTRO_DONE_KEY)) {
        showNav()
        revealText(0.15)
        buildPhotoTimeline(true)
        return restoreNav
      }

      // 1. Load: on the inner element so it never fights the scroll tween
      gsap.fromTo(logoInner.current, { opacity: 0, scale: 0.02 }, { opacity: 1, scale: 1, duration: 2, ease: 'power3.out' })

      // Distance from the viewport centre (where the hero logo sits) to the nav logo
      const target = () => {
        const r = navLogo.getBoundingClientRect()
        return {
          x: r.left + r.width / 2 - window.innerWidth / 2,
          // The nav logo scrolls with the page: use its document position (where it sits
          // at scrollY 0, which is where finish() returns to) not its current one
          y: r.top + window.scrollY + r.height / 2 - window.innerHeight / 2,
          scale: r.width / LOGO_SIZE,
        }
      }

      // 2. Fly to the nav, then a short hold so the scrubbed logo has visibly landed
      const logoTl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: '+=120%',
          pin: true,
          scrub: 0.6,
          invalidateOnRefresh: true,
          onLeave: (self) => finish(self),
        },
      })
      logoTl
        .to(mover.current, { x: () => target().x, y: () => target().y, scale: () => target().scale, ease: 'power2.inOut', duration: 1 })
        .to({}, { duration: 0.25 })

      let unlockScroll: (() => void) | null = null

      // 3. Tear the logo intro down, fade the links in and reveal the text, scroll locked
      function finish(self: ScrollTrigger) {
        sessionStorage.setItem(INTRO_DONE_KEY, '1')
        unlockScroll = lockScroll()
        gsap.set(navLogo, { opacity: 1 })
        gsap.set(mover.current, { autoAlpha: 0 })
        gsap.to(navMenu, { opacity: 1, duration: 0.6, ease: 'power2.out' })

        // Removing the pin removes its spacer. The pinned hero sat at the top of the
        // viewport, so jump to the pin's start — the same view, minus any overshoot.
        const start = self.start
        logoTl.kill()
        self.kill()
        window.scrollTo(0, start)
        ScrollTrigger.refresh()
        revealText(0.1).eventCallback('onComplete', () => {
          unlockScroll?.()
          unlockScroll = null
          buildPhotoTimeline(true) // 4. now scroll drives the photo
        })
      }

      return () => {
        unlockScroll?.()
        restoreNav()
      }
    },
    { scope: section },
  )

  // The wrapper stays React-owned: GSAP inserts its pin-spacer *inside* it, so React can
  // unmount the hero on client-side navigation without tripping over the moved DOM node.
  return (
    <div>
      <section ref={section} className={styles.hero} data-hero-intro>
        <div ref={mover} className={styles.mover}>
          <div ref={logoInner} className={styles.logo}>
            <SanityImage image={logo} width={LOGO_SIZE} height={LOGO_SIZE} alt={alt} priority />
          </div>
        </div>

        {/* The label keeps the masked words one readable heading */}
        <h1 ref={title} className={styles.title} aria-label={`${name}, ${role}`}>
          {[name, role].map((line, i) => (
            <span key={i} className={styles.line} aria-hidden>
              <MaskedWords text={line} attr="data-hero-word" />
            </span>
          ))}
        </h1>

        {intro.length > 0 && (
          <p ref={sub} className={styles.sub}>
            {intro.map((line, i) => (
              <span key={i} className={styles.line}>
                <MaskedWords text={line} attr="data-hero-sub" />
              </span>
            ))}
          </p>
        )}

        {photo?.asset && (
          <div ref={photoBox} className={styles.photo}>
            <div ref={photoInner} className={styles.photoInner}>
              <SanityImage image={photo} fill sizes="100vw" />
            </div>
          </div>
        )}

        {photo?.asset && wordmark && (
          <p ref={mark} className={styles.wordmark} aria-hidden>
            <span className={styles.mask}>
              <span className={styles.word} data-hero-mark>
                {wordmark}
              </span>
            </span>
          </p>
        )}
      </section>
    </div>
  )
}
