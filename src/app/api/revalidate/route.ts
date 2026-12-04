import { revalidateTag } from 'next/cache'
import type { NextRequest } from 'next/server'
import { parseBody } from 'next-sanity/webhook'

/**
 * Sanity webhook target. Configure a GROQ-powered webhook in sanity.io/manage:
 *   URL: https://<your-domain>/api/revalidate   Projection: {_type}
 *   Secret: same value as SANITY_REVALIDATE_SECRET
 */
export async function POST(req: NextRequest) {
  try {
    const { isValidSignature, body } = await parseBody<{ _type?: string }>(
      req,
      process.env.SANITY_REVALIDATE_SECRET,
    )
    if (!isValidSignature) return new Response('Invalid signature', { status: 401 })
    if (!body?._type) return new Response('Bad request', { status: 400 })

    revalidateTag(body._type, 'max')
    return Response.json({ revalidated: body._type })
  } catch (err) {
    console.error(err)
    return new Response('Error', { status: 500 })
  }
}
