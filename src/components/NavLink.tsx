import Link from 'next/link'
import type { Link as NavItem } from '@/sanity/types'

/** One nav link — external URLs open in a new tab, internal ones use client-side routing. */
export function NavLink({ item }: { item: NavItem }) {
  if (/^https?:\/\//.test(item.url)) {
    return (
      <a href={item.url} target="_blank" rel="noreferrer">
        {item.label} ↗
      </a>
    )
  }
  return <Link href={item.url}>{item.label}</Link>
}
