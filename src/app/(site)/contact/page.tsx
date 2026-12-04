import type { Metadata } from 'next'
import { PageHeading } from '@/components/PageHeading'
import { ContactForm } from '@/components/ContactForm'
import { getContactPage, getSiteSettings } from '@/sanity/lib/data'
import styles from '@/app/(site)/contact/contact.module.scss'

export const metadata: Metadata = { title: 'Contact' }

export default async function ContactPage() {
  const [contact, settings] = await Promise.all([getContactPage(), getSiteSettings()])

  return (
    <>
      <PageHeading title={contact?.heading ?? 'Contact'} left={contact?.kicker} right={settings?.locations?.join(' · ')} />
      <div className={styles.body}>
        <aside className={styles.direct}>
          <p className={styles.label}>Say hello</p>
          {settings?.email && (
            <a href={`mailto:${settings.email}`} className={styles.email}>
              {settings.email} →
            </a>
          )}
          <p className={styles.note}>{contact?.directNote}</p>

          <p className={styles.label}>Connect</p>
          <ul>
            {settings?.socials?.map((s) => (
              <li key={s._key ?? s.url}>
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </aside>

        <ContactForm steps={contact?.steps ?? []} successHeading={contact?.successHeading} successText={contact?.successText} />
      </div>
    </>
  )
}
