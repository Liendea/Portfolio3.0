import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { ProjectHero } from '@/components/sections/project/ProjectHero'
import { ProjectOverview } from '@/components/sections/project/ProjectOverview'
import { ProjectGallery } from '@/components/sections/project/ProjectGallery'
import { ProjectStatement } from '@/components/sections/project/ProjectStatement'
import { DesignToCode } from '@/components/sections/project/DesignToCode'
import { NextProject } from '@/components/sections/project/NextProject'
import { ProjectTestimonial } from '@/components/sections/project/ProjectTestimonial'
import { PLACEHOLDER_TESTIMONIALS, showPlaceholders } from '@/lib/placeholders'
import { getProject, getProjectSlugs } from '@/sanity/lib/data'
import styles from '@/components/sections/project/project.module.scss'

type Props = PageProps<'/work/[slug]'>

export async function generateStaticParams() {
  const slugs = await getProjectSlugs()
  // Cache Components needs at least one entry at build time; unknown slugs 404 below.
  return slugs.length ? slugs.map((slug) => ({ slug })) : [{ slug: '__placeholder' }]
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const project = await getProject(slug)
  return { title: project?.title, description: project?.intro }
}

export default function ProjectPage(props: Props) {
  return (
    <Suspense>
      <ProjectContent {...props} />
    </Suspense>
  )
}

async function ProjectContent({ params }: Props) {
  const { slug } = await params
  const project = await getProject(slug)
  if (!project) notFound()
  // Dev-only placeholder until an approved quote is linked to this project in Sanity
  const testimonial = project.testimonial ?? (showPlaceholders ? PLACEHOLDER_TESTIMONIALS[2] : null)

  return (
    <article>
      <ProjectHero project={project} />
      <div className={styles.body}>
        <ProjectOverview project={project} />
        <ProjectGallery rows={project.gallery} />
        <ProjectStatement statement={project.statement} />
        <DesignToCode media={project.designToCode} />
        {testimonial && <ProjectTestimonial testimonial={testimonial} />}
        {project.next && project.next.slug !== project.slug && <NextProject next={project.next} />}
      </div>
    </article>
  )
}
