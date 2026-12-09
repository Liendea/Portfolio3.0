import { SanityImage } from '@/components/media/SanityImage'
import { SanityVideo } from '@/components/media/SanityVideo'
import type { SanityMedia as SanityMediaType } from '@/sanity/types'

type Props = { media?: SanityMediaType; sizes?: string; className?: string }

/** Renders an image or a video block from Sanity, depending on its type. */
export function SanityMedia({ media, sizes, className }: Props) {
  if (!media) return null
  if (media._type === 'videoWithPoster') return <SanityVideo video={media} className={className} />
  return <SanityImage image={media} sizes={sizes} className={className} />
}
