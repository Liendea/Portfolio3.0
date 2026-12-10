import type { AboutPage } from '@/sanity/types'
import styles from '@/components/sections/about/about.module.scss'

/** Label left, one column per group on the right — no rule between groups. */
export function TechStack({ groups }: { groups?: AboutPage['techGroups'] }) {
  return (
    <section className={styles.row}>
      <h2 className={styles.label}>Tech stack</h2>
      <div className={styles.techGroups}>
        {groups?.map((g) => (
          <div key={g._key}>
            <h3 className={styles.techTitle}>{g.title}</h3>
            <ul className={styles.techItems}>
              {g.items?.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
