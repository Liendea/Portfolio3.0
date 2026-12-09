import Image, { type ImageProps } from 'next/image'
import { urlFor } from '@/sanity/lib/image'
import type { SanityImage as SanityImageType } from '@/sanity/types'

type Props = Omit<ImageProps, 'src' | 'alt'> & { image?: SanityImageType; alt?: string }

/** Renders a Sanity image through next/image, keeping the Studio crop + hotspot. */
export function SanityImage({ image, alt, fill, width, height, ...rest }: Props) {
  if (!image?.asset) return null
  const dims = image.asset.metadata?.dimensions
  const lqip = image.asset.metadata?.lqip
  const hotspot = image.hotspot ? `${image.hotspot.x * 100}% ${image.hotspot.y * 100}%` : undefined

  return (
    <Image
      src={urlFor(image).url()}
      alt={alt ?? image.alt ?? ''}
      {...(fill ? { fill: true } : { width: width ?? dims?.width ?? 1600, height: height ?? dims?.height ?? 1000 })}
      placeholder={lqip ? 'blur' : 'empty'}
      blurDataURL={lqip}
      style={hotspot ? { objectPosition: hotspot } : undefined}
      {...rest}
    />
  )
}
