import type { AboutPage } from '@/sanity/types'
import styles from '@/components/sections/about/about.module.scss'

export function TechStack({ groups }: { groups?: AboutPage['techGroups'] }) {
  return (
    <section className={styles.row}>
      <h2 className={styles.label}>Tech stack</h2>
      <div className={styles.techGroups}>
        {groups?.map((g) => (
          <div key={g._key}>
            <h3 className={styles.techTitle}>{g.title}</h3>
            <p className={styles.techItems}>
              {g.items?.map((item, i) => (
                <span key={item}>
                  {item}
                  {i < (g.items?.length ?? 0) - 1 && <span className={styles.sep}> · </span>}
                </span>
              ))}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
