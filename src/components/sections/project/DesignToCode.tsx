import type { Project } from '@/sanity/types'
import { SanityMedia } from '@/components/media/SanityMedia'
import styles from '@/components/sections/project/project.module.scss'

export function DesignToCode({ media }: { media?: Project['designToCode'] }) {
  const design = media?.design?.[0]
  const build = media?.build?.[0]
  if (!design && !build) return null
  return (
    <section className={styles.designToCode}>
      <p className={styles.label}>From Figma to code</p>
      <div className={styles.gallery} data-layout="half">
        <div className={styles.galleryItem}>
          <SanityMedia media={design} sizes="50vw" />
        </div>
        <div className={styles.galleryItem}>
          <SanityMedia media={build} sizes="50vw" />
        </div>
      </div>
    </section>
  )
}
