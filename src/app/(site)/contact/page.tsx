import type { Metadata } from 'next'
import { PageHeading } from '@/components/ui/PageHeading/PageHeading'
import { ContactForm } from '@/components/ui/ContactForm/ContactForm'
import { ContactDirect } from '@/components/sections/contact/ContactDirect'
import { getContactPage, getSiteSettings } from '@/sanity/lib/data'
import styles from '@/components/sections/contact/contact.module.scss'

export const metadata: Metadata = { title: 'Contact' }

export default async function ContactPage() {
  const [contact, settings] = await Promise.all([getContactPage(), getSiteSettings()])

  return (
    <>
      <PageHeading title={contact?.heading ?? 'Contact'} left={contact?.kicker} right={settings?.locations?.join(' · ')} />
      <div className={styles.body}>
        <ContactDirect email={settings?.email} note={contact?.directNote} socials={settings?.socials} />
        <ContactForm steps={contact?.steps ?? []} successHeading={contact?.successHeading} successText={contact?.successText} />
      </div>
    </>
  )
}
