'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { HomePage } from '@/sanity/types'
import styles from '@/components/layout/Footer/Footer.module.scss'

type Props = {
  kicker: string
  text: string
  teaser?: HomePage['aboutTeaser']
}

/**
 * Top row of the footer: the about teaser on the left, the contact CTA on the right.
 * Each is hidden on the page it links to (/about, /contact).
 */
export function FooterTop({ kicker, text, teaser }: Props) {
  const pathname = usePathname()
  const showTeaser = pathname !== '/about' && !!teaser?.text
  const showCta = pathname !== '/contact'
  if (!showTeaser && !showCta) return null

  return (
    <div className={styles.ctaRow}>
      {showTeaser && (
        // Same build as the CTA: the label is the link text, the whole block links to /about
        <Link href="/about" className={styles.teaser}>
          <span className={styles.label}>{teaser?.linkLabel ?? 'More about me'} →</span>
          <span className={styles.teaserText}>{teaser?.text}</span>
        </Link>
      )}
      {showCta && (
        <Link href="/contact" className={styles.cta}>
          <span className={styles.label}>{kicker}</span>
          <span className={styles.ctaText}>{text} →</span>
        </Link>
      )}
    </div>
  )
}
