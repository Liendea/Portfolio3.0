import type { Metadata } from 'next'
import { PortableText } from 'next-sanity'
import { PageHeading } from '@/components/PageHeading'
import { SanityImage } from '@/components/SanityImage'
import { GithubStats } from '@/components/GithubStats'
import { getGithubStats } from '@/lib/github'
import { getAboutPage, getSiteSettings } from '@/sanity/lib/data'
import styles from '@/app/(site)/about/about.module.scss'

export const metadata: Metadata = { title: 'About' }

export default async function AboutPage() {
  const [about, settings] = await Promise.all([getAboutPage(), getSiteSettings()])
  const githubStats = about?.githubUsername ? await getGithubStats(about.githubUsername) : null
  const lf = about?.lookingFor
  const lfMeta = [
    ['Type', lf?.type],
    ['Available', lf?.available],
    ['Location', lf?.location],
  ].filter(([, v]) => v)

  return (
    <>
      <PageHeading title={about?.heading ?? 'About'} left={about?.kicker} right={settings?.locations?.join(' · ')} />

      <div className={styles.body}>
        <section className={styles.positioning}>
          {about?.portrait && (
            <div className={styles.portrait}>
              <SanityImage image={about.portrait} sizes="25vw" />
            </div>
          )}
          <p className={styles.positioningText}>{about?.positioning}</p>
        </section>

        <section className={styles.row}>
          <h2 className={styles.label}>Looking for roles</h2>
          <ul className={styles.roles}>
            {lf?.roles?.map((r) => <li key={r}>{r}</li>)}
          </ul>
        </section>
        {lfMeta.map(([k, v]) => (
          <div key={k} className={styles.metaRow}>
            <span className={styles.label}>{k}</span>
            <span>{v}</span>
          </div>
        ))}
        <div className={styles.ctas}>
          {about?.cvUrl && (
            <a href={`${about.cvUrl}?dl=`} className={styles.pill}>
              Download CV ↓
            </a>
          )}
          <a href="/contact" className={styles.pill}>
            Get in touch →
          </a>
        </div>

        <section className={styles.row}>
          <h2 className={styles.label}>Tech stack</h2>
          <div className={styles.techGroups}>
            {about?.techGroups?.map((g) => (
              <div key={g._key}>
                <h3 className={styles.techTitle}>{g.title}</h3>
                <p className={styles.techItems}>
                  {g.items?.map((item, i) => (
                    <span key={item}>
                      {item}
                      {i < (g.items?.length ?? 0) - 1 && <span className={styles.sep}> · </span>}
                    </span>
                  ))}
                </p>
              </div>
            ))}
          </div>
        </section>

        {about?.githubUsername &&
          (githubStats ? (
            <GithubStats stats={githubStats} />
          ) : (
            // Stats unavailable (no token / API down): keep the plain profile link
            <section className={styles.row}>
              <h2 className={styles.label}>GitHub</h2>
              <a href={`https://github.com/${about.githubUsername}`} target="_blank" rel="noreferrer">
                @{about.githubUsername} ↗
              </a>
            </section>
          ))}

        <section className={styles.row}>
          <h2 className={styles.label}>{about?.storyLabel}</h2>
          <div className={styles.story}>{about?.story && <PortableText value={about.story} />}</div>
        </section>

        {/* LAB 03 — placeholder */}
        <section className={styles.lab}>
          <p className={`${styles.label} ${styles.labCaption}`}>{about?.labCaption}</p>
        </section>
      </div>
    </>
  )
}
