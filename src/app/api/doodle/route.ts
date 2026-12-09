import { escapeHtml, sendEmail } from '@/lib/email'
import { clientIp, rateLimited } from '@/lib/rateLimit'

const PREFIX = 'data:image/png;base64,'
const MAX_BASE64 = 2_500_000 // ~1.8 MB PNG — the board exports at most 1600px wide
const MAX_NAME = 60

type Body = { image?: unknown; name?: unknown; website?: unknown }

/** LAB 03: a visitor's chalkboard doodle, emailed to Linda as a PNG. */
export async function POST(req: Request) {
  let body: Body
  try {
    body = (await req.json()) as Body
  } catch {
    return Response.json({ error: 'Bad request' }, { status: 400 })
  }

  // Honeypot: a hidden field people never see. Bots fill it — pretend it worked.
  if (typeof body.website === 'string' && body.website.length > 0) return Response.json({ ok: true })

  if (rateLimited(`doodle:${clientIp(req)}`, 3, 10 * 60 * 1000)) {
    return Response.json({ error: 'Too many doodles — try again in a few minutes.' }, { status: 429 })
  }

  const image = typeof body.image === 'string' ? body.image : ''
  if (!image.startsWith(PREFIX) || image.length > MAX_BASE64) {
    return Response.json({ error: 'Invalid image' }, { status: 400 })
  }
  const content = image.slice(PREFIX.length)
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, MAX_NAME) : ''
  const who = name || 'a visitor'

  try {
    await sendEmail({
      subject: `New doodle from ${who}`,
      text: `${who} left you a doodle on lindabengtsson.dev (attached).`,
      html: `<p><strong>${escapeHtml(who)}</strong> left you a doodle on the chalkboard (LAB 03).</p>
<p><img src="cid:doodle" alt="Doodle" style="max-width:100%;border-radius:8px" /></p>`,
      attachments: [{ filename: 'doodle.png', content, content_id: 'doodle' }],
    })
  } catch (err) {
    console.error(err)
    return Response.json({ error: "Couldn't send right now." }, { status: 502 })
  }
  return Response.json({ ok: true })
}
