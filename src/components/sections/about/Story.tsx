import type { PortableTextBlock } from 'next-sanity'
import type { AboutPage } from '@/sanity/types'
import { ScrollyStory } from '@/components/sections/about/ScrollyStory'
import styles from '@/components/sections/about/about.module.scss'

/** Plain text of one Portable Text block (the scroll effect works per word, so marks are dropped). */
function blockText(block: PortableTextBlock): string {
  return (block.children ?? []).map((child) => ('text' in child && typeof child.text === 'string' ? child.text : '')).join('')
}

export function Story({ label, story }: { label?: string; story?: AboutPage['story'] }) {
  const paragraphs = (story ?? []).map(blockText).filter((p) => p.trim())

  return (
    <section className={styles.story}>
      <h2 className={styles.label}>{label}</h2>
      <ScrollyStory paragraphs={paragraphs} />
    </section>
  )
}
