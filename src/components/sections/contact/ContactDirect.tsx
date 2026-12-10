import type { Link } from '@/sanity/types'
import { ArrowIcon } from '@/components/ui/ArrowIcon/ArrowIcon'
import styles from '@/components/sections/contact/contact.module.scss'

type Props = { email?: string; note?: string; socials?: Link[] }

/** The left column: direct email, a short note and social links. */
export function ContactDirect({ email, note, socials }: Props) {
  return (
    <aside className={styles.direct}>
      <p className={styles.label}>Say hello</p>
      {email && (
        <a href={`mailto:${email}`} className={styles.email}>
          {email} →
        </a>
      )}
      <p className={styles.note}>{note}</p>

      <p className={styles.label}>Connect</p>
      <ul>
        {socials?.map((s) => (
          <li key={s._key ?? s.url}>
            <a href={s.url} target="_blank" rel="noreferrer" className={styles.social}>
              {s.label}
              <ArrowIcon />
            </a>
          </li>
        ))}
      </ul>
    </aside>
  )
}
