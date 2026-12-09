import type { AboutPage } from '@/sanity/types'
import styles from '@/components/sections/about/about.module.scss'

type Props = {
  lookingFor?: AboutPage['lookingFor']
  cvUrl?: string
}

/** Roles, the type/available/location rows and the CV + contact buttons. */
export function LookingFor({ lookingFor, cvUrl }: Props) {
  const meta = [
    ['Type', lookingFor?.type],
    ['Available', lookingFor?.available],
    ['Location', lookingFor?.location],
  ].filter(([, v]) => v)

  return (
    <>
      <section className={styles.row}>
        <h2 className={styles.label}>Looking for roles</h2>
        <ul className={styles.roles}>
          {lookingFor?.roles?.map((r) => <li key={r}>{r}</li>)}
        </ul>
      </section>
      {meta.map(([k, v]) => (
        <div key={k} className={styles.metaRow}>
          <span className={styles.label}>{k}</span>
          <span>{v}</span>
        </div>
      ))}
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
    </>
  )
}
