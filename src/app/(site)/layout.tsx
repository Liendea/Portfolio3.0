import type { Metadata } from 'next'
import { Footer } from '@/components/layout/Footer/Footer'
import { Nav } from '@/components/layout/Nav/Nav'
import { MenuProvider } from '@/components/layout/Menu/MenuProvider'
import { SiteFrame } from '@/components/layout/Menu/SiteFrame'
import { MenuPanel } from '@/components/layout/Menu/MenuPanel'
import { getHomePage, getSiteSettings } from '@/sanity/lib/data'

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings()
  return {
    title: { default: settings?.seoTitle ?? settings?.name ?? 'Portfolio', template: `%s — ${settings?.name ?? 'Portfolio'}` },
    description: settings?.seoDescription,
  }
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  // The about teaser is edited on the home page document but shown in the footer
  const [settings, home] = await Promise.all([getSiteSettings(), getHomePage()])
  return (
    <MenuProvider>
      <SiteFrame>
        <Nav settings={settings} />
        <main>{children}</main>
        <Footer settings={settings} aboutTeaser={home?.aboutTeaser} />
      </SiteFrame>
      <MenuPanel items={settings?.navItems ?? []} email={settings?.email} socials={settings?.socials} />
    </MenuProvider>
  )
}
