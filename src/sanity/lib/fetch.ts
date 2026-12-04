import { cacheLife, cacheTag } from 'next/cache'
import type { QueryParams } from 'next-sanity'
import { client } from '@/sanity/lib/client'


/**
 * Cached Sanity fetch. Every document type is used as a cache tag, so the
 * /api/revalidate webhook can expire exactly what changed when content is published.
 */
export async function sanityFetch<T>({
  query,
  params = {},
  tags,
}: {
  query: string
  params?: QueryParams
  tags: string[]
}): Promise<T | null> {
  'use cache'
  // Dev: the server regenerates in the background after 1s, so Studio edits show up on
  // the next reload. stale/expire stay ≥ 5 min so the data still counts as part of the
  // App Shell — shorter lifetimes (like the 'seconds' preset) make Cache Components flag
  // the layout as blocking.
  // Production: cached for days, expired by the /api/revalidate webhook on publish.
  if (process.env.NODE_ENV === 'development') cacheLife({ stale: 300, revalidate: 1, expire: 3600 })
  else cacheLife('days')
  cacheTag(...tags)

  if (!client) return null
  return client.fetch<T>(query, params)
}
