import type { AboutPage } from '@/sanity/types'
import styles from '@/components/sections/about/about.module.scss'

type Props = {
  lookingFor?: AboutPage['lookingFor']
  cvUrl?: string
}

/** Roles on one line, type/available/location as three columns, then the CV + contact buttons. */
export function LookingFor({ lookingFor, cvUrl }: Props) {
  const roles = lookingFor?.roles ?? []
  const meta = (
    [
      ['Type', lookingFor?.type],
      ['Available', lookingFor?.available],
      ['Location', lookingFor?.location],
    ] as const
  ).flatMap(([label, value]) => (value ? [{ label, value }] : []))

  return (
    <div className={styles.lookingFor}>
      {roles.length > 0 && (
        <div>
          <h2 className={`${styles.label} ${styles.muted}`}>Looking for roles</h2>
          <ul className={styles.roles}>
            {roles.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      )}
      {meta.length > 0 && (
        <dl className={styles.meta}>
          {meta.map(({ label, value }) => (
            <div key={label} className={styles.metaItem}>
              <dt className={`${styles.label} ${styles.muted}`}>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className={styles.ctas}>
        {cvUrl && (
          <a href={`${cvUrl}?dl=`} className={styles.pill}>
            Download CV ↓
          </a>
        )}
        <a href="/contact" className={styles.pill}>
          Get in touch →
        </a>
      </div>
    </div>
  )
}
