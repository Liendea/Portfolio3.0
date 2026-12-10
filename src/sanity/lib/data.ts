import type { AboutPage, ContactPage, HomePage, Project, ProjectCard, SiteSettings } from '@/sanity/types'
import { sanityFetch } from '@/sanity/lib/fetch'
import {
  aboutPageQuery,
  contactPageQuery,
  homePageQuery,
  projectQuery,
  projectSlugsQuery,
  projectsQuery,
  siteSettingsQuery,
} from '@/sanity/lib/queries'

export const getSiteSettings = () => sanityFetch<SiteSettings>({ query: siteSettingsQuery, tags: ['siteSettings'] })
export const getHomePage = () => sanityFetch<HomePage>({ query: homePageQuery, tags: ['homePage', 'project', 'testimonial'] })
export const getProjects = async () => (await sanityFetch<ProjectCard[]>({ query: projectsQuery, tags: ['project'] })) ?? []
export const getProjectSlugs = async () => (await sanityFetch<string[]>({ query: projectSlugsQuery, tags: ['project'] })) ?? []
export const getProject = (slug: string) => sanityFetch<Project>({ query: projectQuery, params: { slug }, tags: ['project', 'testimonial'] })
export const getAboutPage = () => sanityFetch<AboutPage>({ query: aboutPageQuery, tags: ['aboutPage'] })
export const getContactPage = () => sanityFetch<ContactPage>({ query: contactPageQuery, tags: ['contactPage'] })
