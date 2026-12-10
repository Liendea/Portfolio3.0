'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import { LOGO_MATERIALS, type LogoMaterialId } from '@/components/labs/LogoLab/logoMaterials'
import styles from '@/components/labs/LogoLab/LogoLab.module.scss'

// three.js only loads in the browser, and only once the lab is near the viewport
const Logo3D = dynamic(() => import('@/components/labs/LogoLab/Logo3D'), { ssr: false })

export function LogoLab() {
  const ref = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false) // load three.js when we're one viewport away
  const [active, setActive] = useState(false) // run the render loop only while visible
  const [surface, setSurface] = useState<LogoMaterialId>('chrome')

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const near = new IntersectionObserver(([e]) => e.isIntersecting && setMounted(true), { rootMargin: '100% 0px' })
    const visible = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { threshold: 0 })
    near.observe(el)
    visible.observe(el)
    return () => {
      near.disconnect()
      visible.disconnect()
    }
  }, [])

  return (
    <div ref={ref} className={styles.stage}>
      {mounted && <Logo3D active={active} surface={surface} />}
      <div className={styles.controls}>
        <p className={styles.hint}>Press and hold the logo to turn it</p>
        <div className={styles.picker} role="group" aria-label="Logo material">
          {LOGO_MATERIALS.map((m) => (
            <button
              key={m.id}
              type="button"
              className={styles.option}
              aria-pressed={surface === m.id}
              onClick={() => setSurface(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
