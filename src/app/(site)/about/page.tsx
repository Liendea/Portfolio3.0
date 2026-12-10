import type { Metadata } from 'next'
import { PageHeading } from '@/components/ui/PageHeading/PageHeading'
import { Positioning } from '@/components/sections/about/Positioning'
import { LookingFor } from '@/components/sections/about/LookingFor'
import { TechStack } from '@/components/sections/about/TechStack'
import { GithubSection } from '@/components/sections/about/GithubSection'
import { Story } from '@/components/sections/about/Story'
import { AboutLab } from '@/components/sections/about/AboutLab'
import { getGithubStats } from '@/lib/github'
import { getAboutPage, getSiteSettings } from '@/sanity/lib/data'
import styles from '@/components/sections/about/about.module.scss'

export const metadata: Metadata = { title: 'About' }

export default async function AboutPage() {
  const [about, settings] = await Promise.all([getAboutPage(), getSiteSettings()])
  const githubStats = about?.githubUsername ? await getGithubStats(about.githubUsername) : null

  return (
    <>
      <PageHeading title={about?.heading ?? 'About'} left={about?.kicker} right={settings?.locations?.join(' · ')} />

      <div className={styles.body}>
        <Positioning portrait={about?.portrait} text={about?.positioning}>
          <LookingFor lookingFor={about?.lookingFor} cvUrl={about?.cvUrl} />
        </Positioning>
        <TechStack groups={about?.techGroups} />
        <Story label={about?.storyLabel} story={about?.story} />
        {about?.githubUsername && <GithubSection username={about.githubUsername} stats={githubStats} />}
        <AboutLab caption={about?.labCaption} />
      </div>
    </>
  )
}
