import { defineField, defineType } from 'sanity'

export const contactPage = defineType({
  name: 'contactPage',
  title: 'Contact page',
  type: 'document',
  fields: [
    defineField({ name: 'heading', type: 'string', initialValue: 'Contact' }),
    defineField({ name: 'kicker', type: 'string', initialValue: "LET'S TALK" }),
    defineField({ name: 'directNote', type: 'string', initialValue: 'Prefer email? Skip the form and write directly.' }),
    defineField({ name: 'steps', title: 'Form steps', type: 'array', of: [{ type: 'formStep' }], validation: (r) => r.max(5) }),
    defineField({ name: 'successHeading', type: 'string', initialValue: 'Thanks — talk soon!' }),
    defineField({ name: 'successText', type: 'text', rows: 2 }),
  ],
  preview: { prepare: () => ({ title: 'Contact page' }) },
})
