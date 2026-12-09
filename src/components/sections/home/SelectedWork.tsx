import Link from 'next/link'
import type { ProjectCard } from '@/sanity/types'
import { ProjectGrid } from '@/components/ui/ProjectCard/ProjectCard'
import styles from '@/components/sections/home/home.module.scss'

export function SelectedWork({ projects }: { projects: ProjectCard[] }) {
  return (
    <section className={styles.section} aria-labelledby="projects-heading">
      <div className={styles.sectionHead}>
        <h2 id="projects-heading">Selected work</h2>
        <Link href="/work">All projects →</Link>
      </div>
      <ProjectGrid projects={projects} />
    </section>
  )
}
