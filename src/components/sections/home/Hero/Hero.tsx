'use client'

import { useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Observer } from 'gsap/Observer'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import { useGSAP } from '@gsap/react'
import { SanityImage } from '@/components/media/SanityImage'
import { useMenu } from '@/components/layout/Menu/MenuProvider'
import type { SanityImage as SanityImageType } from '@/sanity/types'
import styles from '@/components/sections/home/Hero/Hero.module.scss'

gsap.registerPlugin(ScrollTrigger, Observer, ScrollToPlugin, useGSAP)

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

export type HeroSlide = {
  key: string
  /** Word or phrase from the intro text that this image stands for */
  word: string
  image?: SanityImageType
  label?: string
}

type Props = {
  logo?: SanityImageType
  alt: string
  name: string
  role: string
  intro: string[]
  photo?: SanityImageType
  sequence?: HeroSlide[]
}

type Segment = { text: string; slide: number }

/** Splits the sentence into plain text and the slides' words (slide = -1 for plain text). */
function segmentSentence(sentence: string, words: string[]): Segment[] {
  const out: Segment[] = []
  let from = 0
  words.forEach((word, slide) => {
    const at = sentence.toLowerCase().indexOf(word.toLowerCase(), from)
    if (at < 0) return
    if (at > from) out.push({ text: sentence.slice(from, at), slide: -1 })
    out.push({ text: sentence.slice(at, at + word.length), slide })
    from = at + word.length
  })
  if (from < sentence.length) out.push({ text: sentence.slice(from), slide: -1 })
  return out
}

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Home hero — one continuous sequence, modelled on an editorial tagline reel:
 * 1. Load: the logo fades in and grows to 280px (2s).
 * 2. Scroll (pinned, scrubbed): the logo flies up and lands on the nav logo.
 * 3. Landed: nav links fade in, scrolling locks, the title then the intro lines slide up
 *    word by word from behind masks. Scrolling unlocks when the last line is in.
 * 4. Scroll (pinned, scrubbed): a small portrait grows from the centre and pushes the
 *    title up and the intro down, holds, then expands to full bleed over the text.
 * 5. Full bleed: the intro sentence moves down into the bottom-left corner, large and
 *    white, and scrolling steps through the sequence — each black-and-white image
 *    highlights its word in the sentence (useful / clear / a little playful).
 * Steps 1–3 run once per session; step 4 is plain scroll and reverses on the way back.
 */
export function Hero({ logo, alt, name, role, intro, photo, sequence = [] }: Props) {
  const section = useRef<HTMLElement>(null)
  const mover = useRef<HTMLDivElement>(null)
  const logoInner = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const sub = useRef<HTMLParagraphElement>(null)
  const photoBox = useRef<HTMLDivElement>(null)
  const photoInner = useRef<HTMLDivElement>(null)
  const caption = useRef<HTMLDivElement>(null)
  const captionText = useRef<HTMLParagraphElement>(null)
  const [introDone, setIntroDone] = useState(false)
  const slides = sequence.filter((s) => s.image?.asset)
  const segments = segmentSentence(intro.join(' '), slides.map((s) => s.word))
  const { framed } = useMenu()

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
          // The rule between them draws down from the title, then the intro rises
          .fromTo(q('[data-hero-divider]'), { scaleY: 0 }, { scaleY: 1, duration: 0.7, ease: 'expo.out' }, 0.3)
          .fromTo(q('[data-hero-sub]'), { y: 0, yPercent: 110 }, { yPercent: 0, duration: 0.8, ease: 'expo.out', stagger: 0.03 }, 0.45),
      )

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
        setIntroDone(true) // step 4 is parked in its small state below
        return restoreNav
      }
      if (sessionStorage.getItem(INTRO_DONE_KEY)) {
        showNav()
        revealText(0.15)
        setIntroDone(true)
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
          setIntroDone(true) // 4. now scroll drives the photo
        })
      }

      return () => {
        unlockScroll?.()
        restoreNav()
      }
    },
    { scope: section },
  )

  // Step 4, built once the intro is done. Rebuilt when the site moves into / out of the
  // scaled menu frame: a fixed pin can't work inside a transformed parent, so the pin
  // switches to a transform there (a fixed pin is smoother with normal window scrolling).
  useGSAP(
    (_context, contextSafe) => {
      const el = section.current
      if (!introDone || !el || !contextSafe) return
      const pinType = framed ? 'transform' : 'fixed'
      let seqObserver: Observer | null = null

      // Step 4. Sizes are functions so they re-measure on resize (invalidateOnRefresh).
      const buildPhotoTimeline = (scrubbed: boolean) => {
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

        // Snap points: the settled state of each image in the sequence (progress 0–1)
        const seqPoints = () => slides.map((_, i) => (tl.labels[`seq${i}`] ?? 0) / tl.duration())

        // In the sequence, any wheel / trackpad / touch scroll jumps straight to the next (or
        // previous) image. Input is swallowed while it travels and for a moment after, so a
        // trackpad's inertia tail doesn't skip images.
        const COOLDOWN = 250 // ms after a jump lands
        let busyUntil = 0
        let animating = false
        // Stop 0 is the intro (name + text, before the photo); then one stop per image
        const seqScroll = () => [tl.scrollTrigger?.start ?? 0, ...slides.map((_, i) => tl.scrollTrigger?.labelToScroll(`seq${i}`) ?? 0)]
        const currentIndex = () => {
          const y = window.scrollY
          const pts = seqScroll()
          return pts.reduce((best, p, i) => (Math.abs(p - y) < Math.abs(pts[best] - y) ? i : best), 0)
        }
        const goTo = (y: number, duration = 0.5, ease = 'power3.inOut') => {
          animating = true
          gsap.to(window, {
            scrollTo: { y, autoKill: false },
            duration,
            ease,
            overwrite: true,
            onComplete: () => {
              animating = false
              busyUntil = performance.now() + COOLDOWN
              syncObserver()
            },
          })
        }
        const step = (dir: 1 | -1) => {
          if (animating || performance.now() < busyUntil) return
          const st = tl.scrollTrigger
          if (!st) return
          const i = currentIndex()
          const stops = seqScroll()
          const last = stops.length - 1
          // Intro <-> first image plays the whole photo growth: longer, with a gentle ease (the
          // timeline's own eases already shape it, so a strong one here makes it snap)
          const GROW = { duration: 2, ease: 'sine.inOut' }
          if (dir > 0) {
            if (i === 0) goTo(stops[1], GROW.duration, GROW.ease)
            else goTo(i < last ? stops[i + 1] : st.end + 2) // last: release the pin
          } else if (i > 0) {
            if (i === 1) goTo(stops[0], GROW.duration * 0.85, GROW.ease)
            else goTo(stops[i - 1])
          }
        }
        const observer =
          scrubbed && slides.length > 0
            ? Observer.create({
                target: window,
                type: 'wheel,touch',
                // -1 makes the wheel agree with touch: scrolling down / swiping up = "up" here
                wheelSpeed: -1,
                tolerance: 2, // the smallest scroll counts
                preventDefault: true,
                onUp: () => step(1), // next image
                onDown: () => step(-1), // previous image
              })
            : null
        seqObserver = observer
        observer?.disable()
        // Only active while the page sits on one of the sequence images (or is travelling)
        function syncObserver() {
          if (!observer) return
          const p = tl.scrollTrigger?.progress ?? 0
          const pts = seqPoints()
          const atTop = window.scrollY <= (tl.scrollTrigger?.start ?? 0) + 2
          // From the intro (top of the page) to the last image; scrolling up at the very top is a no-op
          const inside = (atTop || p > 0) && p <= pts[pts.length - 1] + 0.003
          if (inside || animating) observer.enable()
          else observer.disable()
        }

        const tl: gsap.core.Timeline = gsap.timeline({
          paused: !scrubbed,
          scrollTrigger: scrubbed
            ? {
                trigger: el,
                start: 'top top',
                end: `+=${150 + slides.length * 60}%`,
                pin: true,
                pinType,
                scrub: 0.15,
                invalidateOnRefresh: true,
                // Wheel / trackpad / touch steps are driven by the Observer below; snapping
                // only tidies up other ways of scrolling.
                snap:
                  slides.length > 0
                    ? {
                        snapTo: (value: number, self?: ScrollTrigger) => {
                          // Stopped somewhere in the photo growth (keyboard, scrollbar): finish the
                          // move in the scroll's direction — on to the first image or back to the intro
                          // Never fight an Observer step that is still travelling
                          if (animating || performance.now() < busyUntil) return value
                          const first = seqPoints()[0]
                          const dir = self?.direction ?? 1
                          if (value > 0.001 && value < first) return dir > 0 ? first : 0
                          return value
                        },
                        duration: { min: 0.3, max: 0.6 },
                        delay: 0.05,
                        ease: 'power2.inOut',
                        inertia: false,
                      }
                    : undefined,
                onUpdate: () => syncObserver(),
              }
            : undefined,
        })
        tl.fromTo(photoBox.current, { width: 0, height: 0 }, { width: () => small().w, height: () => small().h, ease: 'power3.out', duration: 0.6 }, 0)
          .to(title.current, { y: () => -spread(), ease: 'power3.out', duration: 0.6 }, 0)
          .to(textBelow, { y: () => spread(), ease: 'power3.out', duration: 0.6 }, 0)
          // The photo grows where the rule is: fade the rule out as it appears
          .to(el.querySelector('[data-hero-divider]'), { opacity: 0, ease: 'none', duration: 0.25 }, 0)
          .addLabel('small')
          .to(photoBox.current, { width: () => small().w * 1.04, height: () => small().h * 1.04, ease: 'none', duration: 0.2 })
          .to(photoBox.current, { width: () => stage().w, height: () => stage().h, ease: 'power2.inOut', duration: 0.9 })
          .fromTo(photoInner.current, { scale: 1.15 }, { scale: 1, ease: 'none', duration: 1 }, 'small+=0.2')
          .addLabel('full')

        // 5. The intro moves into the corner: it fades out while travelling towards the big
        // caption, and the caption arrives from where the intro was (offsets are layout
        // positions, so transforms and the pin don't skew them)
        const cap = caption.current
        const capText = captionText.current
        const subEl = sub.current
        if (slides.length > 0 && cap && capText && subEl) {
          const q = (sel: string) => Array.from(el.querySelectorAll<HTMLElement>(sel))
          const marks = slides.map((_, i) => q(`[data-hero-mark="${i}"]`))
          const metas = slides.map((_, i) => q(`[data-hero-meta="${i}"]`))
          const imgs = slides.map((_, i) => q(`[data-hero-slide="${i}"]`))
          const ratio = () => parseFloat(getComputedStyle(subEl).fontSize) / parseFloat(getComputedStyle(capText).fontSize)
          const delta = () => ({
            x: el.clientWidth / 2 - (cap.offsetLeft + capText.offsetWidth / 2),
            y: subEl.offsetTop + subEl.offsetHeight / 2 + spread() - (cap.offsetTop + capText.offsetTop + capText.offsetHeight / 2),
          })
          tl.to(subEl, { x: () => -delta().x, y: () => spread() - delta().y, scale: () => 1 / ratio(), opacity: 0, color: '#fff', ease: 'power2.in', duration: 0.6 }, 'full-=0.5')
            .fromTo(
              capText,
              { x: () => delta().x, y: () => delta().y, scale: ratio, transformOrigin: '50% 50%' },
              { x: 0, y: 0, scale: 1, ease: 'power3.out', duration: 0.9 },
              'full-=0.3',
            )
            .fromTo(cap, { autoAlpha: 0 }, { autoAlpha: 1, ease: 'none', duration: 0.3 }, 'full-=0.3')
            .fromTo(q('[data-hero-shade]'), { opacity: 0 }, { opacity: 1, ease: 'none', duration: 0.6 }, 'full-=0.3')
            .to(marks[0], { opacity: 1, ease: 'none', duration: 0.3 }, 'full+=0.3')
            .addLabel('seq0', 'full+=0.6')
            .to({}, { duration: 0.6 })

          // One scroll step per image: crossfade the image, move the highlight, swap the label
          for (let i = 1; i < slides.length; i++) {
            const at = `step${i}`
            tl.addLabel(at)
              .fromTo(imgs[i], { opacity: 0 }, { opacity: 1, ease: 'power1.inOut', duration: 0.6 }, at)
              .to(marks[i - 1], { opacity: 0.32, ease: 'none', duration: 0.4 }, at)
              .to(marks[i], { opacity: 1, ease: 'none', duration: 0.4 }, at)
              .to(metas[i - 1], { opacity: 0, ease: 'none', duration: 0.3 }, at)
              .fromTo(metas[i], { opacity: 0 }, { opacity: 1, ease: 'none', duration: 0.3 }, `${at}+=0.3`)
              .addLabel(`seq${i}`, `${at}+=0.6`)
              .to({}, { duration: 0.6 })
          }
        }
        tl.to({}, { duration: 0.4 })
        syncObserver() // the timeline exists now: switch the Observer on if we're in the hero
        return tl
      }

      // Next frame: SiteFrame lifts/drops the site after this effect, measure after that
      const id = requestAnimationFrame(
        contextSafe(() => {
          const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
          const tl = buildPhotoTimeline(!reduceMotion)
          if (reduceMotion) tl?.seek('small')
          // The new pin-spacer pushes everything below the hero down: re-measure the
          // ScrollTriggers further down the page (e.g. the pinned Testimonials)
          ScrollTrigger.refresh()
        }),
      )
      return () => {
        cancelAnimationFrame(id)
        seqObserver?.kill()
      }
    },
    { scope: section, dependencies: [introDone, framed], revertOnUpdate: true },
  )

  // The wrapper stays React-owned: GSAP inserts its pin-spacer *inside* it, so React can
  // unmount the hero on client-side navigation without tripping over the moved DOM node.
  return (
    <div>
      <section ref={section} className={styles.hero} data-hero-intro>
        <div ref={mover} className={styles.mover}>
          <div ref={logoInner} className={styles.logo} data-logo>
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

        {/* Vertical rule between the title and the intro */}
        {intro.length > 0 && <span className={styles.divider} data-hero-divider aria-hidden />}

        {intro.length > 0 && (
          <p ref={sub} className={styles.sub}>
            {intro.map((line, i) => (
              <span key={i} className={styles.line}>
                <MaskedWords text={line} attr="data-hero-sub" />
              </span>
            ))}
          </p>
        )}

        {(slides.length > 0 || photo?.asset) && (
          // data-nav-theme: the Menu button turns white over the photo
          <div ref={photoBox} className={styles.photo} data-nav-theme="dark">
            <div ref={photoInner} className={styles.photoInner}>
              {slides.length > 0 ? (
                // The sequence's first image is the photo that grows; the others fade in on top
                slides.map((s, i) => (
                  <div key={s.key} className={styles.slide} data-hero-slide={i}>
                    <SanityImage image={s.image} fill sizes="100vw" />
                  </div>
                ))
              ) : (
                <SanityImage image={photo} fill sizes="100vw" />
              )}
            </div>
            <div className={styles.shade} data-hero-shade aria-hidden />
          </div>
        )}

        {slides.length > 0 && (
          // The intro, large in the corner: the active word is white, the rest dimmed
          <div ref={caption} className={styles.caption} aria-hidden>
            <p ref={captionText} className={styles.captionText}>
              {segments.map((seg, i) =>
                seg.slide < 0 ? (
                  <span key={i}>{seg.text}</span>
                ) : (
                  <span key={i} className={styles.mark} data-hero-mark={seg.slide}>
                    {seg.text}
                  </span>
                ),
              )}
            </p>
            <div className={styles.captionMeta}>
              {slides.map((s, i) => (
                <span key={s.key} className={styles.metaItem} data-hero-meta={i}>
                  <span>
                    {pad(i + 1)} / {pad(slides.length)}
                  </span>
                  <span>{s.label}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
