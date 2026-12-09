/**
 * Sends an email through Resend's REST API (no SDK needed). Server only — the API key
 * never reaches the browser.
 *
 * Env: RESEND_API_KEY, CONTACT_FORM_RECIPIENT_EMAIL, and optionally RESEND_FROM.
 * Without RESEND_FROM it sends from Resend's test sender, which only delivers to the
 * address that owns the Resend account. Verify lindabengtsson.dev in Resend and set
 * RESEND_FROM="Portfolio <hello@lindabengtsson.dev>" to send from your own domain.
 */
type Attachment = {
  filename: string
  /** base64, no data: prefix */
  content: string
  /** set to show the attachment inline: <img src="cid:..."> in the html */
  content_id?: string
}

type Email = {
  subject: string
  html: string
  text: string
  replyTo?: string
  attachments?: Attachment[]
}

export async function sendEmail({ subject, html, text, replyTo, attachments }: Email) {
  const apiKey = process.env.RESEND_API_KEY
  const to = process.env.CONTACT_FORM_RECIPIENT_EMAIL
  if (!apiKey || !to) throw new Error('Email is not configured (RESEND_API_KEY / CONTACT_FORM_RECIPIENT_EMAIL)')

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.RESEND_FROM ?? 'Portfolio <onboarding@resend.dev>',
      to: [to],
      subject,
      html,
      text,
      ...(replyTo ? { reply_to: replyTo } : {}),
      ...(attachments?.length ? { attachments } : {}),
    }),
  })
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`)
}

/** Escapes user text for the email's HTML */
export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c)
}
