import type { ReactNode } from 'react'
import type { SanityImage as SanityImageType } from '@/sanity/types'
import { SanityImage } from '@/components/media/SanityImage'
import styles from '@/components/sections/about/about.module.scss'

/** Portrait left, positioning text right — with the "looking for" block (children) below the text. */
export function Positioning({
  portrait,
  text,
  children,
}: {
  portrait?: SanityImageType
  text?: string
  children?: ReactNode
}) {
  return (
    <section className={styles.intro}>
      {portrait && (
        <div className={styles.portrait}>
          <SanityImage image={portrait} sizes="25vw" />
        </div>
      )}
      <div className={styles.introContent}>
        <p className={styles.positioningText}>{text}</p>
        {children}
      </div>
    </section>
  )
}
