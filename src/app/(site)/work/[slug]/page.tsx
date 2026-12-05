import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { SanityImage } from '@/components/SanityImage'
import { SanityMedia } from '@/components/SanityMedia'
import { getProject, getProjectSlugs } from '@/sanity/lib/data'
import styles from '@/app/(site)/work/[slug]/project.module.scss'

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

  const meta = [
    ['Scope', project.scope?.join(' · ')],
    ['Stack', project.stack?.join(' · ')],
    ['Role', [project.role, project.context].filter(Boolean).join(' — ')],
    ['Year', project.year],
  ].filter(([, v]) => v)

  return (
    <article>
      <div className={styles.hero} data-dark={project.heroIsDark || undefined}>
        <SanityImage image={project.heroImage ?? project.coverImage} fill priority sizes="100vw" className={styles.heroImage} />
      </div>

      <div className={styles.body}>
        <h1 className={styles.title}>{project.title}</h1>

        <div className={styles.row}>
          <p className={styles.label}>{project.label}</p>
          <p className={styles.intro}>{project.intro}</p>
        </div>

        <dl className={styles.meta}>
          {meta.map(([k, v]) => (
            <div key={String(k)} className={styles.metaRow}>
              <dt className={styles.label}>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>

        {!!project.links?.length && (
          <div className={styles.links}>
            {project.links.map((l) => (
              <a key={l._key ?? l.url} href={l.url} target="_blank" rel="noreferrer" className={styles.pill}>
                {l.label} ↗
              </a>
            ))}
          </div>
        )}

        {project.gallery?.map((row) => (
          <div key={row._key} className={styles.gallery} data-layout={row.layout}>
            {row.images?.map((item, i) => (
              <div key={i} className={styles.galleryItem}>
                <SanityMedia media={item} sizes={row.layout === 'full' ? '100vw' : '50vw'} />
              </div>
            ))}
          </div>
        ))}

        {project.statement?.text && (
          <section className={styles.statement}>
            <p className={styles.label}>{project.statement.label}</p>
            <p className={styles.statementText}>{project.statement.text}</p>
          </section>
        )}

        {(project.designToCode?.design?.[0] || project.designToCode?.build?.[0]) && (
          <section className={styles.designToCode}>
            <p className={styles.label}>From Figma to code</p>
            <div className={styles.gallery} data-layout="half">
              <div className={styles.galleryItem}>
                <SanityMedia media={project.designToCode.design?.[0]} sizes="50vw" />
              </div>
              <div className={styles.galleryItem}>
                <SanityMedia media={project.designToCode.build?.[0]} sizes="50vw" />
              </div>
            </div>
          </section>
        )}

        {project.next && project.next.slug !== project.slug && (
          <Link href={`/work/${project.next.slug}`} className={styles.next}>
            <span className={styles.nextText}>
              <span className={styles.label}>Next project</span>
              <span className={styles.nextTitle}>{project.next.title} →</span>
              <span className={styles.label}>
                {[project.next.year, ...(project.next.disciplines ?? [])].filter(Boolean).join(' · ')}
              </span>
            </span>
            {project.next.coverImage?.asset && (
              <span className={styles.nextImage}>
                <SanityImage image={project.next.coverImage} sizes="(min-width: 768px) 50vw, 100vw" alt="" />
              </span>
            )}
          </Link>
        )}
      </div>
    </article>
  )
}
