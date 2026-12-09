import { defineField, defineType } from 'sanity'

export const homePage = defineType({
  name: 'homePage',
  title: 'Home page',
  type: 'document',
  fields: [
    defineField({ name: 'heroName', type: 'string', initialValue: 'Linda Bengtsson', description: 'Hero title, line 1 — revealed when the logo has landed in the nav' }),
    defineField({ name: 'heroRole', type: 'string', initialValue: 'Design engineer', description: 'Hero title, line 2' }),
    defineField({ name: 'heroIntro', type: 'text', rows: 4, description: 'Small text under the hero title — one short line per row (about 4 rows)' }),
    defineField({ name: 'heroImage', type: 'imageWithAlt', description: 'Portrait that grows between the title and intro, then expands to full bleed' }),
    defineField({
      name: 'heroSequence',
      title: 'Hero sequence',
      type: 'array',
      validation: (r) => r.max(4),
      description:
        'Full-bleed images the hero scrolls through after the photo has grown. Each one highlights a word or phrase from the intro text (e.g. useful / clear / a little playful). Shown in black and white.',
      of: [
        {
          type: 'object',
          name: 'heroSlide',
          fields: [
            defineField({ name: 'word', type: 'string', validation: (r) => r.required(), description: 'Exactly as written in the intro text, e.g. "a little playful"' }),
            defineField({ name: 'image', type: 'imageWithAlt', validation: (r) => r.required() }),
            defineField({ name: 'project', type: 'reference', to: [{ type: 'project' }], description: 'Shown as the label in the corner' }),
          ],
          preview: { select: { title: 'word', subtitle: 'project.title', media: 'image' } },
        },
      ],
    }),
    defineField({ name: 'heroWordmark', type: 'string', initialValue: 'Linda', description: 'Big white text across the top of the full-bleed hero photo' }),
    defineField({
      name: 'featuredProjects',
      type: 'array',
      of: [{ type: 'reference', to: [{ type: 'project' }] }],
      validation: (r) => r.max(4),
      description: 'Shown in the projects section on the home page (max 4)',
    }),
    defineField({
      name: 'aboutTeaser',
      type: 'object',
      fields: [
        defineField({ name: 'text', type: 'text', rows: 3 }),
        defineField({ name: 'linkLabel', type: 'string', initialValue: 'More about me' }),
      ],
    }),
    defineField({
      name: 'labs',
      type: 'object',
      description: 'Captions for the lab interludes',
      fields: [
        defineField({ name: 'lab01', title: 'LAB 01 caption', type: 'string', initialValue: 'LAB 01 — MICRO COMPONENTS · GSAP · CSS' }),
        defineField({ name: 'lab02', title: 'LAB 02 caption', type: 'string', initialValue: 'LAB 02 — 3D LOGO · THREE.JS · R3F' }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: 'Home page' }) },
})
