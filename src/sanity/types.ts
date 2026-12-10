import type { PortableTextBlock } from 'next-sanity'

/**
 * Hand-written types matching ./lib/queries.ts.
 * Tip: replace with generated types later via `npx sanity typegen generate`.
 */
export interface SanityImage {
  _type: 'image' | 'imageWithAlt'
  alt?: string
  asset?: { _id: string; url: string; metadata?: { lqip?: string; dimensions?: { width: number; height: number; aspectRatio: number } } }
  hotspot?: { x: number; y: number; width: number; height: number }
  crop?: { top: number; bottom: number; left: number; right: number }
}

export interface SanityVideo {
  _type: 'videoWithPoster'
  _key?: string
  alt?: string
  url?: string
  poster?: SanityImage
}

export type SanityMedia = SanityImage | SanityVideo

export interface Link {
  _key?: string
  label: string
  url: string
}

export interface SiteSettings {
  name?: string
  email?: string
  locations?: string[]
  socials?: Link[]
  navItems?: Link[]
  footerCtaKicker?: string
  footerCta?: string
  seoTitle?: string
  seoDescription?: string
  logo?: SanityImage
  logoLight?: SanityImage
  logoSvgUrl?: string
}

export interface ProjectCard {
  _id: string
  title: string
  slug: string
  year: number
  disciplines?: ('Design' | 'Dev')[]
  scope?: string[]
  coverImage?: SanityImage
}

export interface Testimonial {
  _id: string
  quote: string
  name: string
  role?: string
  company?: string
  photo?: SanityImage
}

export interface GalleryRow {
  _key: string
  layout: 'full' | 'half'
  images?: SanityMedia[]
}

export interface Project extends ProjectCard {
  label?: string
  intro?: string
  stack?: string[]
  role?: string
  context?: string
  links?: Link[]
  heroIsDark?: boolean
  heroImage?: SanityImage
  gallery?: GalleryRow[]
  statement?: { label?: string; text?: string }
  designToCode?: { design?: SanityMedia[]; build?: SanityMedia[] }
  testimonial?: Testimonial | null
  next?: ProjectCard | null
}

export interface HomePage {
  heroName?: string
  heroRole?: string
  heroIntro?: string
  heroImage?: SanityImage
  heroWordmark?: string
  heroSequence?: { _key: string; word: string; image?: SanityImage; project?: string }[]
  aboutTeaser?: { text?: string; linkLabel?: string }
  labs?: { lab01?: string; lab02?: string }
  featuredProjects?: ProjectCard[]
  testimonials?: Testimonial[]
}

export interface AboutPage {
  heading?: string
  kicker?: string
  positioning?: string
  portrait?: SanityImage
  lookingFor?: { roles?: string[]; type?: string; available?: string; location?: string }
  cvUrl?: string
  techGroups?: { _key: string; title: string; items?: string[] }[]
  storyLabel?: string
  story?: PortableTextBlock[]
  githubUsername?: string
  labCaption?: string
}

export interface FormStep {
  _key: string
  key: string
  label?: string
  question: string
  inputType: 'choice' | 'text' | 'textarea' | 'email'
  options?: string[]
  placeholder?: string
  required?: boolean
}

export interface ContactPage {
  heading?: string
  kicker?: string
  directNote?: string
  steps?: FormStep[]
  successHeading?: string
  successText?: string
}
