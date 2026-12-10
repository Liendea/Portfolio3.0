import type { Testimonial } from '@/sanity/types'
import { TestimonialAttribution } from '@/components/ui/Testimonial/TestimonialAttribution'
import styles from '@/components/sections/project/project.module.scss'

/** A large pull quote from the client/supervisor, label left and quote right. Sits above Next project. */
export function ProjectTestimonial({ testimonial }: { testimonial: Testimonial }) {
  return (
    <section className={styles.testimonial}>
      <h2 className={styles.label}>Testimonial</h2>
      <figure className={styles.testimonialBody}>
        <blockquote className={styles.testimonialQuote}>“{testimonial.quote}”</blockquote>
        <TestimonialAttribution testimonial={testimonial} />
      </figure>
    </section>
  )
}
