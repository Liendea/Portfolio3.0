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
          { title: 'Full width (1 item)', value: 'full' },
          { title: 'Two columns (2 items)', value: 'half' },
        ],
        layout: 'radio',
      },
      initialValue: 'half',
      validation: (r) => r.required(),
    }),
    defineField({
      // Kept as `images` so existing rows stay valid; holds images and videos.
      name: 'images',
      title: 'Media',
      type: 'array',
      of: [{ type: 'imageWithAlt' }, { type: 'videoWithPoster' }],
      validation: (r) =>
        r.required().custom((images, ctx) => {
          const layout = (ctx.parent as { layout?: string })?.layout
          const count = images?.length ?? 0
          if (layout === 'full' && count !== 1) return 'Full width rows take exactly 1 image or video'
          if (layout === 'half' && count !== 2) return 'Two-column rows take exactly 2 images or videos'
          return true
        }),
    }),
  ],
  preview: {
    select: { layout: 'layout', first: 'images.0', poster: 'images.0.poster' },
    prepare: ({ layout, first, poster }) => ({
      title: layout === 'full' ? 'Full width' : 'Two columns',
      media: first?._type === 'videoWithPoster' ? poster : first,
    }),
  },
})
