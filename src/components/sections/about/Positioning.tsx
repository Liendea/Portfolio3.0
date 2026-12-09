import type { SanityImage as SanityImageType } from '@/sanity/types'
import { SanityImage } from '@/components/media/SanityImage'
import styles from '@/components/sections/about/about.module.scss'

export function Positioning({ portrait, text }: { portrait?: SanityImageType; text?: string }) {
  return (
    <section className={styles.positioning}>
      {portrait && (
        <div className={styles.portrait}>
          <SanityImage image={portrait} sizes="25vw" />
        </div>
      )}
      <p className={styles.positioningText}>{text}</p>
    </section>
  )
}
