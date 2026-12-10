import { getHomePage, getSiteSettings } from '@/sanity/lib/data'
import { Hero, type HeroSlide } from '@/components/sections/home/Hero/Hero'
import { SelectedWork } from '@/components/sections/home/SelectedWork'
import { LabSection } from '@/components/sections/home/LabSection'
import { ContourField } from '@/components/labs/ContourField/ContourField'
import { LogoLab } from '@/components/labs/LogoLab/LogoLab'
import { Testimonials } from '@/components/sections/home/Testimonials/Testimonials'
import { PLACEHOLDER_TESTIMONIALS, showPlaceholders } from '@/lib/placeholders'

// Shown until heroIntro is filled in Sanity
const HERO_INTRO_PLACEHOLDER = 'Designing and building\ninterfaces that are\nuseful, clear\nand a little playful'

// Until heroSequence is filled in Sanity: these words with the first featured projects
const FALLBACK_WORDS = ['useful', 'clear', 'a little playful']

export default async function HomePage() {
  const [home, settings] = await Promise.all([getHomePage(), getSiteSettings()])
  const intro = (home?.heroIntro ?? HERO_INTRO_PLACEHOLDER).split('\n').map((line) => line.trim()).filter(Boolean)
  const sequence: HeroSlide[] = home?.heroSequence?.length
    ? home.heroSequence.map((s) => ({ key: s._key, word: s.word, image: s.image, label: s.project }))
    : (home?.featuredProjects ?? []).slice(0, FALLBACK_WORDS.length).map((p, i) => ({
        key: p._id,
        word: FALLBACK_WORDS[i],
        image: p.coverImage,
        label: p.title,
      }))
  // Dev-only placeholders until approved quotes are in Sanity
  const testimonials = home?.testimonials?.length ? home.testimonials : showPlaceholders ? PLACEHOLDER_TESTIMONIALS : []

  return (
    <>
      <Hero
        logo={settings?.logo}
        alt={settings?.name ?? ''}
        name={home?.heroName ?? 'Linda Bengtsson'}
        role={home?.heroRole ?? 'Design engineer'}
        intro={intro}
        photo={home?.heroImage}
        sequence={sequence}
      />

      <SelectedWork projects={home?.featuredProjects ?? []} />

      {/* LAB 01 — contour field, shaped by the mouse */}
      <LabSection label={home?.labs?.lab01} crosshair>
        <ContourField />
      </LabSection>

      {/* LAB 02 — 3D logo with swappable surfaces, auto-rotates, stops on hover */}
      <LabSection label={home?.labs?.lab02}>
        <LogoLab />
      </LabSection>

      <Testimonials items={testimonials} />
    </>
  )
}
