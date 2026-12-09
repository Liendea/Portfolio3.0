import { ChalkBoard } from '@/components/labs/ChalkBoard/ChalkBoard'
import styles from '@/components/sections/about/about.module.scss'

/** LAB 03 — a chalkboard visitors can doodle on */
export function AboutLab({ caption }: { caption?: string }) {
  return (
    <section className={styles.lab}>
      <p className={`${styles.label} ${styles.labCaption}`}>{caption}</p>
      <div className={styles.labBoard}>
        <ChalkBoard />
      </div>
    </section>
  )
}
