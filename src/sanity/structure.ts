import type { StructureResolver } from 'sanity/structure'

const singleton = (S: Parameters<StructureResolver>[0], id: string, title: string) =>
  S.listItem().title(title).id(id).child(S.document().schemaType(id).documentId(id))

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      singleton(S, 'homePage', 'Home page'),
      S.listItem()
        .title('Projects')
        .schemaType('project')
        .child(S.documentTypeList('project').title('Projects').defaultOrdering([{ field: 'order', direction: 'asc' }])),
      S.listItem()
        .title('Testimonials')
        .schemaType('testimonial')
        .child(S.documentTypeList('testimonial').title('Testimonials').defaultOrdering([{ field: 'order', direction: 'asc' }])),
      singleton(S, 'aboutPage', 'About page'),
      singleton(S, 'contactPage', 'Contact page'),
      S.divider(),
      singleton(S, 'siteSettings', 'Site settings'),
    ])
