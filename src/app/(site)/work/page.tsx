import type { Metadata } from 'next'
import { PageHeading } from '@/components/ui/PageHeading/PageHeading'
import { ProjectGrid } from '@/components/ui/ProjectCard/ProjectCard'
import { getProjects } from '@/sanity/lib/data'

export const metadata: Metadata = { title: 'Work' }

export default async function WorkPage() {
  const projects = await getProjects()
  return (
    <>
      <PageHeading title="Work" left="Selected work" right={`(${String(projects.length).padStart(2, '0')})`} />
      <ProjectGrid projects={projects} />
    </>
  )
}
