import { PortableText } from 'next-sanity'
import type { AboutPage } from '@/sanity/types'
import styles from '@/components/sections/about/about.module.scss'

export function Story({ label, story }: { label?: string; story?: AboutPage['story'] }) {
  return (
    <section className={styles.row}>
      <h2 className={styles.label}>{label}</h2>
      <div className={styles.story}>{story && <PortableText value={story} />}</div>
    </section>
  )
}
