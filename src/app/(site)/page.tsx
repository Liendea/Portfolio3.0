import Link from 'next/link'
import { ProjectGrid } from '@/components/ProjectCard'
import { getHomePage, getSiteSettings } from '@/sanity/lib/data'
import { Hero } from '@/components/Hero'
import { ContourField } from '@/components/labs/ContourField'
import { LogoLab } from '@/components/labs/LogoLab'
import styles from '@/app/(site)/home.module.scss'

// Shown until heroIntro is filled in Sanity
const HERO_INTRO_PLACEHOLDER = 'Designing and building\ninterfaces that are\nuseful, clear\nand a little playful'

export default async function HomePage() {
  const [home, settings] = await Promise.all([getHomePage(), getSiteSettings()])

  return (
    <>
      <Hero
        logo={settings?.logo}
        alt={settings?.name ?? ''}
        name={home?.heroName ?? 'Linda Bengtsson'}
        role={home?.heroRole ?? 'Design engineer'}
        intro={(home?.heroIntro ?? HERO_INTRO_PLACEHOLDER).split('\n').map((line) => line.trim()).filter(Boolean)}
        photo={home?.heroImage}
        wordmark={home?.heroWordmark ?? 'Linda'}
      />

      <section className={styles.section} aria-labelledby="projects-heading">
        <div className={styles.sectionHead}>
          <h2 id="projects-heading">Selected work</h2>
          <Link href="/work">All projects →</Link>
        </div>
        <ProjectGrid projects={home?.featuredProjects ?? []} />
      </section>

      {/* LAB 01 — contour field, shaped by the mouse */}
      <section className={`${styles.lab} ${styles.labInteractive} ${styles.labCrosshair}`}>
        <ContourField />
        <p className={styles.labLabel}>{home?.labs?.lab01}</p>
      </section>

      <section className={styles.teaser}>
        <p className={styles.teaserText}>{home?.aboutTeaser?.text}</p>
        <Link href="/about" className={styles.teaserLink}>
          {home?.aboutTeaser?.linkLabel ?? 'More about me'} →
        </Link>
      </section>

      {/* LAB 02 — metallic 3D logo, auto-rotates, stops on hover */}
      <section className={`${styles.lab} ${styles.labInteractive}`}>
        <LogoLab />
        <p className={styles.labLabel}>{home?.labs?.lab02}</p>
      </section>
    </>
  )
}
