export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? ''
export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET ?? 'production'
export const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION ?? '2026-11-18'

/** False until NEXT_PUBLIC_SANITY_PROJECT_ID is set — pages render empty states instead of crashing. */
export const isSanityConfigured = projectId.length > 0
