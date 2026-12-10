import { FooterTop } from '@/components/layout/Footer/FooterTop'
import type { HomePage, SiteSettings } from '@/sanity/types'
import { ArrowIcon } from '@/components/ui/ArrowIcon/ArrowIcon'
import styles from '@/components/layout/Footer/Footer.module.scss'

type Props = {
  settings: SiteSettings | null
  aboutTeaser?: HomePage['aboutTeaser']
}

export function Footer({ settings, aboutTeaser }: Props) {
  return (
    <footer className={styles.footer}>
      <FooterTop
        kicker={settings?.footerCtaKicker ?? 'Want to work together?'}
        text={settings?.footerCta ?? "Let's talk"}
        teaser={aboutTeaser}
      />
      <div className={styles.grid}>
        <div>
          <p className={styles.label}>Say hello</p>
          {settings?.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}
        </div>
        <div>
          <p className={styles.label}>Connect</p>
          <ul>
            {(settings?.socials ?? []).map((s) => (
              <li key={s._key ?? s.url}>
                <a href={s.url} target="_blank" rel="noreferrer" className={styles.social}>
                  {s.label}
                  <ArrowIcon />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className={styles.label}>Location</p>
          <p>{(settings?.locations ?? []).join(' · ')}</p>
        </div>
        <p className={styles.copy}>
          © {settings?.name}
        </p>
      </div>
    </footer>
  )
}
