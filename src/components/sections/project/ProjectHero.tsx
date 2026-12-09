import type { Project } from '@/sanity/types'
import { SanityImage } from '@/components/media/SanityImage'
import styles from '@/components/sections/project/project.module.scss'

export function ProjectHero({ project }: { project: Project }) {
  return (
    <div
      className={styles.hero}
      data-dark={project.heroIsDark || undefined}
      // The Menu button turns white over a dark hero image
      data-nav-theme={project.heroIsDark ? 'dark' : undefined}
    >
      <SanityImage image={project.heroImage ?? project.coverImage} fill priority sizes="100vw" className={styles.heroImage} />
    </div>
  )
}
