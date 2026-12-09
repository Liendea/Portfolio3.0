import Link from 'next/link'
import type { ProjectCard as ProjectCardType } from '@/sanity/types'
import { SanityImage } from '@/components/media/SanityImage'
import styles from '@/components/ui/ProjectCard/ProjectCard.module.scss'

export function ProjectCard({ project }: { project: ProjectCardType }) {
  const scope = project.scope ?? []
  return (
    <Link href={`/work/${project.slug}`} className={styles.card}>
      <div className={styles.media}>
        {/* Inner parallax: the image is taller than the frame and shifted on scroll (GSAP) */}
        <SanityImage image={project.coverImage} fill sizes="(min-width: 768px) 50vw, 100vw" className={styles.image} />
      </div>
      <div className={styles.caption}>
        <span>{project.title}</span>
        <span>{project.year}</span>
      </div>
      {scope.length > 0 && (
        <ul className={styles.chips} aria-label="Scope">
          {scope.map((s) => (
            <li key={s} className={styles.chip}>
              {s}
            </li>
          ))}
        </ul>
      )}
    </Link>
  )
}

export function ProjectGrid({ projects }: { projects: ProjectCardType[] }) {
  return (
    <div className={styles.grid}>
      {projects.map((p) => (
        <ProjectCard key={p._id} project={p} />
      ))}
    </div>
  )
}
