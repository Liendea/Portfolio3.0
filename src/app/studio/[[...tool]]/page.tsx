import { NextStudio } from 'next-sanity/studio'
import { isSanityConfigured } from '@/sanity/env'
import config from '@root/sanity.config'

export { metadata, viewport } from 'next-sanity/studio'

export default function StudioPage() {
  if (!isSanityConfigured) {
    return (
      <p style={{ padding: 40, fontFamily: 'monospace' }}>
        Sanity is not configured yet — add NEXT_PUBLIC_SANITY_PROJECT_ID to .env.local and restart the dev server.
      </p>
    )
  }
  return <NextStudio config={config} />
}
