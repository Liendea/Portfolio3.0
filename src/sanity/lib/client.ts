import { createClient } from 'next-sanity'
import { apiVersion, dataset, isSanityConfigured, projectId } from '@/sanity/env'

export const client = isSanityConfigured
  ? createClient({
      projectId,
      dataset,
      apiVersion,
      // The CDN can lag a few seconds behind publishes — skip it in dev
      useCdn: process.env.NODE_ENV === 'production',
      token: process.env.SANITY_API_READ_TOKEN || undefined,
    })
  : null
