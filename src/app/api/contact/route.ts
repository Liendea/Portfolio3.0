import { escapeHtml, sendEmail } from '@/lib/email'
import { clientIp, rateLimited } from '@/lib/rateLimit'

type Answer = { question: string; answer: string; type?: string }
type Body = { answers?: unknown; website?: unknown }

const MAX_FIELDS = 12
const MAX_ANSWER = 5000
const MAX_QUESTION = 300
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Contact page: the multi-step form's answers, emailed to Linda via Resend. */
export async function POST(req: Request) {
  let body: Body
  try {
    body = (await req.json()) as Body
  } catch {
    return Response.json({ error: 'Bad request' }, { status: 400 })
  }

  // Honeypot: hidden field that only bots fill in — pretend it worked
  if (typeof body.website === 'string' && body.website.length > 0) return Response.json({ ok: true })

  if (rateLimited(`contact:${clientIp(req)}`, 5, 10 * 60 * 1000)) {
    return Response.json({ error: 'Too many messages — try again in a few minutes.' }, { status: 429 })
  }

  if (!Array.isArray(body.answers) || body.answers.length === 0 || body.answers.length > MAX_FIELDS) {
    return Response.json({ error: 'Bad request' }, { status: 400 })
  }
  const answers: Answer[] = body.answers
    .filter((a): a is Answer => typeof a === 'object' && a !== null && typeof (a as Answer).question === 'string' && typeof (a as Answer).answer === 'string')
    .map((a) => ({ question: a.question.slice(0, MAX_QUESTION), answer: a.answer.trim().slice(0, MAX_ANSWER), type: a.type }))
  if (!answers.some((a) => a.answer)) return Response.json({ error: 'The form is empty.' }, { status: 400 })

  // Reply straight to the sender when they gave a valid address
  const replyTo = answers.find((a) => a.type === 'email' && EMAIL.test(a.answer))?.answer

  const text = answers.map((a) => `${a.question}\n${a.answer || '—'}`).join('\n\n')
  const html = `<h2 style="font-family:sans-serif">New message from the contact form</h2>
${answers
  .map(
    (a) => `<p style="font-family:sans-serif;margin:0 0 4px;color:#666;font-size:13px">${escapeHtml(a.question)}</p>
<p style="font-family:sans-serif;margin:0 0 20px;white-space:pre-wrap">${escapeHtml(a.answer || '—')}</p>`,
  )
  .join('\n')}`

  try {
    await sendEmail({
      subject: `Portfolio contact${replyTo ? ` — ${replyTo}` : ''}`,
      text,
      html,
      replyTo,
    })
  } catch (err) {
    console.error(err)
    return Response.json({ error: "Couldn't send right now. Try again, or email me directly." }, { status: 502 })
  }
  return Response.json({ ok: true })
}
