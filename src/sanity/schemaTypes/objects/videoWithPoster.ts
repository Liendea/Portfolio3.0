import { defineField, defineType } from 'sanity'

export const videoWithPoster = defineType({
  name: 'videoWithPoster',
  title: 'Video',
  type: 'object',
  description: 'Silent loop. Export as MP4 (H.264, no audio, faststart), ideally under ~5 MB.',
  fields: [
    defineField({
      name: 'video',
      title: 'Video file (MP4)',
      type: 'file',
      options: { accept: 'video/mp4' },
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'poster',
      title: 'Poster image',
      type: 'imageWithAlt',
      description: 'Shown while the video loads and for visitors who prefer reduced motion. Use the first frame.',
      validation: (r) => r.warning().required(),
    }),
    defineField({
      name: 'alt',
      title: 'Description',
      type: 'string',
      description: 'What the video shows, for screen readers.',
    }),
  ],
  preview: {
    select: { alt: 'alt', media: 'poster', filename: 'video.asset.originalFilename' },
    prepare: ({ alt, media, filename }) => ({ title: alt || filename || 'Video', subtitle: 'Video', media }),
  },
})
