import type { Testimonial } from '@/sanity/types'

/** Placeholder content is only shown in `next dev` — never in a production build. */
export const showPlaceholders = process.env.NODE_ENV === 'development'

export const isPlaceholder = (t: Testimonial) => t._id.startsWith('placeholder-')

/** Stand-ins until real, approved quotes are in Sanity. Marked "Placeholder" on the page. */
export const PLACEHOLDER_TESTIMONIALS: Testimonial[] = [
  {
    _id: 'placeholder-manager',
    quote: 'Placeholder: a sentence about how Linda removes bottlenecks by learning what is needed and solving it herself.',
    name: 'Placeholder Name',
    role: 'Former manager',
  },
  {
    _id: 'placeholder-lia',
    quote: 'Placeholder: a sentence about a concrete project from the internship, and what it meant for the team.',
    name: 'Placeholder Name',
    role: 'Internship supervisor',
  },
  {
    _id: 'placeholder-client',
    quote: 'Placeholder: a sentence from a client about the result Linda delivered and how it is used today.',
    name: 'Placeholder Name',
    role: 'Client',
  },
]
