import { FooterCta } from '@/components/FooterCta'
import type { SiteSettings } from '@/sanity/types'
import styles from '@/components/Footer.module.scss'

export function Footer({ settings }: { settings: SiteSettings | null }) {
  return (
    <footer className={styles.footer}>
      <FooterCta kicker={settings?.footerCtaKicker ?? 'Want to work together?'} text={settings?.footerCta ?? "Let's talk"} />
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
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.label} ↗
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
