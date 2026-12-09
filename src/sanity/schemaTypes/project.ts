import { defineArrayMember, defineField, defineType } from 'sanity'

/** One image or one video. Sanity has no single-field union, so it's an array capped at 1. */
const mediaSlot = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: 'array',
    of: [defineArrayMember({ type: 'imageWithAlt' }), defineArrayMember({ type: 'videoWithPoster' })],
    validation: (r) => r.max(1),
  })

export const project = defineType({
  name: 'project',
  title: 'Project',
  type: 'document',
  groups: [
    { name: 'card', title: 'Card (/work)', default: true },
    { name: 'intro', title: 'Intro & meta' },
    { name: 'media', title: 'Media' },
  ],
  orderings: [{ title: 'Manual order', name: 'orderAsc', by: [{ field: 'order', direction: 'asc' }] }],
  fields: [
    // Card
    defineField({ name: 'title', type: 'string', group: 'card', validation: (r) => r.required() }),
    defineField({ name: 'slug', type: 'slug', group: 'card', options: { source: 'title' }, validation: (r) => r.required() }),
    defineField({ name: 'year', type: 'number', group: 'card', validation: (r) => r.required().integer().min(2000).max(2100) }),
    defineField({
      name: 'disciplines',
      type: 'array',
      group: 'card',
      of: [{ type: 'string' }],
      options: { list: ['Design', 'Dev'], layout: 'grid' },
      description: 'Shown next to the year in the Next project link at the bottom of a project page',
    }),
    defineField({ name: 'coverImage', type: 'imageWithAlt', group: 'card', description: '16:10 thumbnail on /work', validation: (r) => r.required() }),
    defineField({ name: 'order', type: 'number', group: 'card', description: 'Lower numbers show first' }),

    // Intro & meta
    defineField({ name: 'label', type: 'string', group: 'intro', description: 'Small mono label next to the intro, e.g. "24/7 OFFICE TV DASHBOARD · SYDNEY"' }),
    defineField({ name: 'intro', type: 'text', rows: 5, group: 'intro', description: '~80 words: the problem and what you did' }),
    defineField({ name: 'scope', type: 'array', group: 'intro', of: [{ type: 'string' }], options: { layout: 'tags' }, description: 'Shown as chips under the title on the project cards (Work, Selected work)' }),
    defineField({ name: 'stack', type: 'array', group: 'intro', of: [{ type: 'string' }], options: { layout: 'tags' } }),
    defineField({ name: 'role', type: 'string', group: 'intro' }),
    defineField({ name: 'context', type: 'string', group: 'intro', description: 'e.g. Internship (LIA), School project, Client' }),
    defineField({ name: 'links', type: 'array', group: 'intro', of: [{ type: 'link' }], description: 'Live site, GitHub, App Store… shown as pill buttons' }),

    // Media
    defineField({ name: 'heroImage', type: 'imageWithAlt', group: 'media', description: 'Full-bleed hero. Falls back to the cover image.' }),
    defineField({ name: 'heroIsDark', type: 'boolean', group: 'media', initialValue: true, description: 'Switches the nav to the light logo over the hero' }),
    defineField({ name: 'gallery', type: 'array', group: 'media', of: [defineArrayMember({ type: 'galleryRow' })] }),
    defineField({
      name: 'statement',
      type: 'object',
      group: 'media',
      fields: [
        defineField({ name: 'label', type: 'string', initialValue: 'OUTCOME' }),
        defineField({ name: 'text', type: 'text', rows: 4 }),
      ],
    }),
    defineField({
      name: 'designToCode',
      title: 'From Figma to code',
      type: 'object',
      group: 'media',
      fields: [
        mediaSlot('design', 'Design (Figma)'),
        mediaSlot('build', 'Built result'),
      ],
    }),
  ],
  preview: {
    select: { title: 'title', year: 'year', media: 'coverImage' },
    prepare: ({ title, year, media }) => ({ title, subtitle: year ? String(year) : undefined, media }),
  },
})
