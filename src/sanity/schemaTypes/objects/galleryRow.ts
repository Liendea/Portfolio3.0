import { defineField, defineType } from 'sanity'

export const galleryRow = defineType({
  name: 'galleryRow',
  title: 'Gallery row',
  type: 'object',
  fields: [
    defineField({
      name: 'layout',
      type: 'string',
      options: {
        list: [
          { title: 'Full width (1 image)', value: 'full' },
          { title: 'Two columns (2 images)', value: 'half' },
        ],
        layout: 'radio',
      },
      initialValue: 'half',
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'images',
      type: 'array',
      of: [{ type: 'imageWithAlt' }],
      validation: (r) =>
        r.required().custom((images, ctx) => {
          const layout = (ctx.parent as { layout?: string })?.layout
          const count = images?.length ?? 0
          if (layout === 'full' && count !== 1) return 'Full width rows take exactly 1 image'
          if (layout === 'half' && count !== 2) return 'Two-column rows take exactly 2 images'
          return true
        }),
    }),
  ],
  preview: {
    select: { layout: 'layout', media: 'images.0' },
    prepare: ({ layout, media }) => ({ title: layout === 'full' ? 'Full width' : 'Two columns', media }),
  },
})
