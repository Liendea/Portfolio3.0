import type { GalleryRow } from '@/sanity/types'
import { SanityMedia } from '@/components/media/SanityMedia'
import styles from '@/components/sections/project/project.module.scss'

export function ProjectGallery({ rows }: { rows?: GalleryRow[] }) {
  return rows?.map((row) => (
    <div key={row._key} className={styles.gallery} data-layout={row.layout}>
      {row.images?.map((item, i) => (
        <div key={i} className={styles.galleryItem}>
          <SanityMedia media={item} sizes={row.layout === 'full' ? '100vw' : '50vw'} />
        </div>
      ))}
    </div>
  ))
}
