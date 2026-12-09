import styles from '@/components/ui/PageHeading/PageHeading.module.scss'

/** Full-width display heading + rule + mono meta row (WORK / About / Contact). */
export function PageHeading({ title, left, right }: { title: string; left?: string; right?: string }) {
  return (
    <header className={styles.wrap}>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.meta}>
        <span>{left}</span>
        <span>{right}</span>
      </div>
    </header>
  )
}
