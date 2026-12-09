import type { Project } from '@/sanity/types'
import styles from '@/components/sections/project/project.module.scss'

export function ProjectStatement({ statement }: { statement?: Project['statement'] }) {
  if (!statement?.text) return null
  return (
    <section className={styles.statement}>
      <p className={styles.label}>{statement.label}</p>
      <p className={styles.statementText}>{statement.text}</p>
    </section>
  )
}
