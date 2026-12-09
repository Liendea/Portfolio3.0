import type { Project } from '@/sanity/types'
import styles from '@/components/sections/project/project.module.scss'

/** Title, label + intro, the ruled meta list and the external links. */
export function ProjectOverview({ project }: { project: Project }) {
  const meta = [
    ['Scope', project.scope?.join(' · ')],
    ['Stack', project.stack?.join(' · ')],
    ['Role', [project.role, project.context].filter(Boolean).join(' — ')],
    ['Year', project.year],
  ].filter(([, v]) => v)

  return (
    <>
      <h1 className={styles.title}>{project.title}</h1>

      <div className={styles.row}>
        <p className={styles.label}>{project.label}</p>
        <p className={styles.intro}>{project.intro}</p>
      </div>

      <dl className={styles.meta}>
        {meta.map(([k, v]) => (
          <div key={String(k)} className={styles.metaRow}>
            <dt className={styles.label}>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>

      {!!project.links?.length && (
        <div className={styles.links}>
          {project.links.map((l) => (
            <a key={l._key ?? l.url} href={l.url} target="_blank" rel="noreferrer" className={styles.pill}>
              {l.label} ↗
            </a>
          ))}
        </div>
      )}
    </>
  )
}
