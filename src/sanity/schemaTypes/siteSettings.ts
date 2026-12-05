import { defineField, defineType } from 'sanity'

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  groups: [
    { name: 'brand', title: 'Brand', default: true },
    { name: 'nav', title: 'Navigation' },
    { name: 'contact', title: 'Contact & footer' },
    { name: 'seo', title: 'SEO' },
  ],
  fields: [
    defineField({ name: 'name', type: 'string', group: 'brand', validation: (r) => r.required() }),
    defineField({ name: 'logo', type: 'imageWithAlt', group: 'brand', description: 'Dark logo, used on light backgrounds' }),
    defineField({ name: 'logoLight', type: 'imageWithAlt', group: 'brand', description: 'White logo, used on dark heroes' }),
    defineField({
      name: 'logoSvg',
      title: 'Logo (SVG source)',
      type: 'file',
      group: 'brand',
      options: { accept: '.svg' },
      description: 'Vector source for the ASCII intro and the 3D logo lab',
    }),
    defineField({ name: 'navItems', type: 'array', of: [{ type: 'link' }], group: 'nav' }),
    defineField({ name: 'email', type: 'string', group: 'contact', validation: (r) => r.email() }),
    defineField({ name: 'locations', type: 'array', of: [{ type: 'string' }], options: { layout: 'tags' }, group: 'contact' }),
    defineField({ name: 'socials', type: 'array', of: [{ type: 'link' }], group: 'contact' }),
    defineField({ name: 'footerCtaKicker', title: 'Footer call to action — small text above', type: 'string', initialValue: 'Want to work together?', group: 'contact' }),
    defineField({ name: 'footerCta', title: 'Footer call to action', type: 'string', initialValue: "Let's talk", group: 'contact' }),
    defineField({ name: 'seoTitle', type: 'string', group: 'seo' }),
    defineField({ name: 'seoDescription', type: 'text', rows: 3, group: 'seo' }),
  ],
  preview: { prepare: () => ({ title: 'Site settings' }) },
})
