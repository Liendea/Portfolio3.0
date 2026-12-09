import Link from 'next/link'
import type { ProjectCard } from '@/sanity/types'
import { SanityImage } from '@/components/media/SanityImage'
import styles from '@/components/sections/project/project.module.scss'

export function NextProject({ next }: { next: ProjectCard }) {
  return (
    <Link href={`/work/${next.slug}`} className={styles.next}>
      <span className={styles.nextText}>
        <span className={styles.label}>Next project</span>
        <span className={styles.nextTitle}>{next.title} →</span>
        <span className={styles.label}>{[next.year, ...(next.disciplines ?? [])].filter(Boolean).join(' · ')}</span>
      </span>
      {next.coverImage?.asset && (
        <span className={styles.nextImage}>
          <SanityImage image={next.coverImage} sizes="(min-width: 768px) 50vw, 100vw" alt="" />
        </span>
      )}
    </Link>
  )
}
