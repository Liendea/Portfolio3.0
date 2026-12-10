import type { SchemaTypeDefinition } from 'sanity'
import { formStep } from '@/sanity/schemaTypes/objects/formStep'
import { galleryRow } from '@/sanity/schemaTypes/objects/galleryRow'
import { imageWithAlt } from '@/sanity/schemaTypes/objects/imageWithAlt'
import { link } from '@/sanity/schemaTypes/objects/link'
import { techGroup } from '@/sanity/schemaTypes/objects/techGroup'
import { videoWithPoster } from '@/sanity/schemaTypes/objects/videoWithPoster'
import { aboutPage } from '@/sanity/schemaTypes/aboutPage'
import { contactPage } from '@/sanity/schemaTypes/contactPage'
import { homePage } from '@/sanity/schemaTypes/homePage'
import { project } from '@/sanity/schemaTypes/project'
import { siteSettings } from '@/sanity/schemaTypes/siteSettings'
import { testimonial } from '@/sanity/schemaTypes/testimonial'

export const singletonTypes = new Set(['siteSettings', 'homePage', 'aboutPage', 'contactPage'])

export const schemaTypes: SchemaTypeDefinition[] = [
  // documents
  siteSettings,
  homePage,
  aboutPage,
  contactPage,
  project,
  testimonial,
  // objects
  imageWithAlt,
  videoWithPoster,
  link,
  galleryRow,
  techGroup,
  formStep,
]
