'use client'

import { useEffect, useRef } from 'react'
import styles from '@/components/labs/ContourField/ContourField.module.scss'

// Number of contour lines (layers) and points per line.
// More = denser, smoother lines but more expensive per frame.
const LAYERS = 70
const POINTS = 190

// Where the swirl rests when the pointer is outside the canvas (fraction of width/height)
const REST_X = 0.5
const REST_Y = 0.5

type ContourFieldProps = {
  className?: string
}

/**
 * Contour field driven by the mouse (port of the scroll-driven ContourField from portfolio 2.1).
 *
 * The same warped blob is drawn as many offset contours with increasing radius and a twist that
 * is strongest near the centre. Instead of scroll speed, the pointer now shapes it:
 * - the swirl's centre eases towards the pointer
 * - contours are pushed away from the pointer inside a soft radius (a "dent" that follows it)
 * - pointer speed spins the twist and speeds up time, then eases back to calm
 * Touch works through pointer events. With prefers-reduced-motion a single still frame is drawn.
 * Line colour comes from the CSS `color` of the canvas, so it follows the theme.
 */
export function ContourField({ className }: ContourFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    const host = canvas?.parentElement
    if (!canvas || !ctx || !host) return

    let width = 0
    let height = 0
    let dpr = 1
    let animationId = 0
    let t = 0
    let running = true
    let strokeColor = '0, 0, 0'

    // Pointer state in canvas pixels. `target*` is where the pointer is, the rest eases towards it.
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0, inside: false }
    let influence = 0 // 0 → 1, how strongly the pointer dents the contours
    let swirl = 0 // extra twist from horizontal pointer movement
    let speedMultiplier = 1
    let lastMoveX = 0
    let lastMoveY = 0

    const BASE_T_STEP = 0.006

    function readColor() {
      // `rgb(r, g, b)` → "r, g, b" so we can add our own alpha per layer
      const match = getComputedStyle(canvas!).color.match(/\d+(\.\d+)?/g)
      if (match && match.length >= 3) strokeColor = `${match[0]}, ${match[1]}, ${match[2]}`
    }

    // Layout size (offsetWidth), not getBoundingClientRect: the open menu scales the site
    // with a CSS transform, which would shrink the measured rect
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas!.width = Math.floor(canvas!.offsetWidth * dpr)
      canvas!.height = Math.floor(canvas!.offsetHeight * dpr)
      width = canvas!.width
      height = canvas!.height
      if (!pointer.inside) {
        pointer.x = pointer.targetX = width * REST_X
        pointer.y = pointer.targetY = height * REST_Y
      }
    }

    function onPointerMove(event: PointerEvent) {
      const rect = canvas!.getBoundingClientRect()
      // Screen px → layout px (differs while the site is scaled down beside the menu)
      const k = rect.width ? canvas!.offsetWidth / rect.width : 1
      const x = (event.clientX - rect.left) * k * dpr
      const y = (event.clientY - rect.top) * k * dpr
      const dx = x - lastMoveX
      const dy = y - lastMoveY
      lastMoveX = x
      lastMoveY = y
      pointer.targetX = x
      pointer.targetY = y
      if (!pointer.inside) {
        // first move after entering: don't treat the jump as speed
        pointer.inside = true
        return
      }
      const speed = Math.hypot(dx, dy) / dpr
      speedMultiplier = Math.min(speedMultiplier + speed * 0.02, 5)
      swirl = Math.max(-1.2, Math.min(1.2, swirl + (dx / dpr) * 0.004))
    }

    function onPointerLeave() {
      pointer.inside = false
      pointer.targetX = width * REST_X
      pointer.targetY = height * REST_Y
    }

    // Deterministic noise helpers (hash → noise2 → fbm)
    function hash(x: number, y: number) {
      const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
      return s - Math.floor(s)
    }

    function noise2(x: number, y: number) {
      const xi = Math.floor(x)
      const yi = Math.floor(y)
      const xf = x - xi
      const yf = y - yi
      const u = xf * xf * (3 - 2 * xf)
      const v = yf * yf * (3 - 2 * yf)
      const a = hash(xi, yi)
      const b = hash(xi + 1, yi)
      const c = hash(xi, yi + 1)
      const d = hash(xi + 1, yi + 1)
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
    }

    function fbm(x: number, y: number) {
      let total = 0
      let amp = 0.5
      let freq = 1
      for (let i = 0; i < 3; i++) {
        total += amp * (noise2(x * freq, y * freq) * 2 - 1)
        amp *= 0.5
        freq *= 2
      }
      return total
    }

    // Petal-shaped warp around the circumference (the wavy, non-circular outline)
    function harmonics(theta: number, layerT: number, tt: number) {
      return (
        0.12 * Math.sin(3 * theta + tt * 0.3) +
        0.08 * Math.sin(5 * theta - tt * 0.2 + layerT * 4) +
        0.05 * Math.sin(7 * theta + tt * 0.15)
      )
    }

    function draw() {
      ctx!.clearRect(0, 0, width, height)

      // Ease towards the pointer (or back to rest)
      pointer.x += (pointer.targetX - pointer.x) * 0.06
      pointer.y += (pointer.targetY - pointer.y) * 0.06
      influence += ((pointer.inside ? 1 : 0) - influence) * 0.05

      // The swirl centre drifts towards the pointer, but only part of the way
      const cx = width * REST_X + (pointer.x - width * REST_X) * 0.35
      const cy = height * REST_Y + (pointer.y - height * REST_Y) * 0.35
      const baseRadius = Math.max(width, height) * 0.55

      // The "dent": contours within this radius are pushed away from the pointer
      const dentRadius = Math.min(width, height) * 0.22
      const dentStrength = 70 * dpr * influence

      ctx!.lineWidth = dpr

      for (let i = 0; i < LAYERS; i++) {
        const layerT = i / LAYERS // 0 (centre) → 1 (outer edge)
        const radiusScale = baseRadius * (0.08 + layerT * 0.92)
        const twist = (2.4 + swirl) * (1 - layerT) * (1 - layerT)

        ctx!.beginPath()
        for (let j = 0; j <= POINTS; j++) {
          const theta = (j / POINTS) * Math.PI * 2
          const warp = fbm(Math.cos(theta) * 0.9 + t * 0.05, Math.sin(theta) * 0.9 + layerT * 2)
          const thetaWarped = theta + twist + warp * 0.35
          const r = radiusScale * (1 + warp * 0.06 + harmonics(theta, layerT, t))

          let x = cx + Math.cos(thetaWarped) * r
          let y = cy + Math.sin(thetaWarped) * r * 0.82

          if (dentStrength > 0.5) {
            const dx = x - pointer.x
            const dy = y - pointer.y
            const dist = Math.hypot(dx, dy) || 1
            const falloff = Math.exp(-(dist * dist) / (2 * dentRadius * dentRadius))
            x += (dx / dist) * dentStrength * falloff
            y += (dy / dist) * dentStrength * falloff
          }

          if (j === 0) ctx!.moveTo(x, y)
          else ctx!.lineTo(x, y)
        }
        ctx!.closePath()

        const opacity = 0.06 + (1 - layerT) * 0.22
        ctx!.strokeStyle = `rgba(${strokeColor}, ${opacity.toFixed(3)})`
        ctx!.stroke()
      }

      // Calm back down until the next movement
      speedMultiplier += (1 - speedMultiplier) * 0.04
      swirl *= 0.985
      t += BASE_T_STEP * speedMultiplier
    }

    function loop() {
      if (!running) return
      draw()
      animationId = requestAnimationFrame(loop)
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    readColor()
    resize()
    window.addEventListener('themechange', readColor)

    if (reduceMotion) {
      draw()
      const onResizeStill = () => {
        resize()
        draw()
      }
      const onThemeStill = () => {
        readColor()
        draw()
      }
      window.addEventListener('resize', onResizeStill)
      window.addEventListener('themechange', onThemeStill)
      return () => {
        window.removeEventListener('resize', onResizeStill)
        window.removeEventListener('themechange', onThemeStill)
        window.removeEventListener('themechange', readColor)
      }
    }

    host.addEventListener('pointermove', onPointerMove, { passive: true })
    host.addEventListener('pointerleave', onPointerLeave)
    window.addEventListener('resize', resize)

    // Only animate while the section is on screen
    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting
        if (visible && !running) {
          running = true
          animationId = requestAnimationFrame(loop)
        } else if (!visible) {
          running = false
          cancelAnimationFrame(animationId)
        }
      },
      { threshold: 0 },
    )
    observer.observe(canvas)
    animationId = requestAnimationFrame(loop)

    return () => {
      running = false
      cancelAnimationFrame(animationId)
      host.removeEventListener('pointermove', onPointerMove)
      host.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('themechange', readColor)
      window.removeEventListener('resize', resize)
      observer.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} className={`${styles.canvas} ${className ?? ''}`} aria-hidden />
}
