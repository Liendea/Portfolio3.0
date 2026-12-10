import type { Testimonial } from '@/sanity/types'
import { SanityImage } from '@/components/media/SanityImage'
import { isPlaceholder } from '@/lib/placeholders'
import styles from '@/components/ui/Testimonial/TestimonialAttribution.module.scss'

/** Optional round photo, name, and "role · company" — the figcaption under a quote. */
export function TestimonialAttribution({ testimonial }: { testimonial: Testimonial }) {
  const meta = [testimonial.role, testimonial.company].filter(Boolean).join(' · ')

  return (
    <figcaption className={styles.attribution}>
      {testimonial.photo?.asset && (
        <span className={styles.photo}>
          <SanityImage image={testimonial.photo} width={88} height={88} sizes="44px" alt="" />
        </span>
      )}
      <span className={styles.text}>
        <span className={styles.name}>{testimonial.name}</span>
        {meta && <span className={styles.meta}>{meta}</span>}
      </span>
      {isPlaceholder(testimonial) && <span className={styles.placeholder}>Placeholder</span>}
    </figcaption>
  )
}
