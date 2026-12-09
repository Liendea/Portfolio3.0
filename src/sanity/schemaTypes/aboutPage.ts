import { defineField, defineType } from 'sanity'

export const aboutPage = defineType({
  name: 'aboutPage',
  title: 'About page',
  type: 'document',
  groups: [
    { name: 'intro', title: 'Intro', default: true },
    { name: 'work', title: 'Looking for & tech' },
    { name: 'story', title: 'Story' },
  ],
  fields: [
    defineField({ name: 'heading', type: 'string', initialValue: 'About', group: 'intro' }),
    defineField({ name: 'kicker', type: 'string', initialValue: 'GET TO KNOW ME', group: 'intro' }),
    defineField({ name: 'portrait', type: 'imageWithAlt', group: 'intro' }),
    defineField({ name: 'positioning', type: 'text', rows: 3, group: 'intro', description: 'One or two sentences on who you are' }),
    defineField({
      name: 'lookingFor',
      type: 'object',
      group: 'work',
      fields: [
        defineField({ name: 'roles', type: 'array', of: [{ type: 'string' }] }),
        defineField({ name: 'type', type: 'string', description: 'e.g. Full-time job, Internship (LIA)' }),
        defineField({ name: 'available', type: 'string', description: 'e.g. From January 2027' }),
        defineField({ name: 'location', type: 'string', description: 'e.g. Åre, Stockholm or remote' }),
      ],
    }),
    defineField({ name: 'cv', title: 'CV (PDF)', type: 'file', options: { accept: 'application/pdf' }, group: 'work' }),
    defineField({ name: 'techGroups', type: 'array', of: [{ type: 'techGroup' }], group: 'work' }),
    defineField({ name: 'storyLabel', type: 'string', initialValue: 'HOW I GOT INTO CODE & DESIGN', group: 'story' }),
    defineField({ name: 'story', type: 'array', of: [{ type: 'block' }], group: 'story' }),
    defineField({ name: 'githubUsername', type: 'string', initialValue: 'Liendea', group: 'story' }),
    defineField({ name: 'labCaption', title: 'LAB 03 caption', type: 'string', initialValue: 'LAB 03 — CHALKBOARD · CANVAS 2D · POINTER EVENTS', group: 'story' }),
  ],
  preview: { prepare: () => ({ title: 'About page' }) },
})
