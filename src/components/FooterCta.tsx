'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import styles from '@/components/Footer.module.scss'

/** Footer call to action — hidden on /contact, which is where it leads. */
export function FooterCta({ kicker, text }: { kicker: string; text: string }) {
  if (usePathname() === '/contact') return null
  return (
    <div className={styles.ctaRow}>
      <Link href="/contact" className={styles.cta}>
        <span className={styles.label}>{kicker}</span>
        <span className={styles.ctaText}>{text} →</span>
      </Link>
    </div>
  )
}
