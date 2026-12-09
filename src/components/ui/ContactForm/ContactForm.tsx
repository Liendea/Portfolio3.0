'use client'

import { useRef, useState } from 'react'
import type { FormStep } from '@/sanity/types'
import styles from '@/components/ui/ContactForm/ContactForm.module.scss'

type Props = { steps: FormStep[]; successHeading?: string; successText?: string }

/**
 * Multi-step form. Steps come from Sanity (Contact page → Form steps).
 * The last step posts every answer (with its question) to /api/contact, which emails
 * them via Resend — reply-to is set to the email answer, if there is one.
 */
export function ContactForm({ steps, successHeading, successText }: Props) {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const honeypot = useRef<HTMLInputElement>(null)

  if (!steps.length) return <p className={styles.empty}>Add form steps in the Studio (Contact page).</p>
  if (sent)
    return (
      <div className={styles.form}>
        <p className={styles.question}>{successHeading}</p>
        <p>{successText}</p>
      </div>
    )

  const step = steps[index]
  const value = answers[step.key] ?? ''
  const canContinue = !step.required || value.trim().length > 0
  const isLast = index === steps.length - 1
  const set = (v: string) => setAnswers((a) => ({ ...a, [step.key]: v }))

  const submit = async () => {
    setSending(true)
    setError('')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: steps.map((s) => ({ question: s.question, answer: answers[s.key] ?? '', type: s.inputType })),
          website: honeypot.current?.value ?? '',
        }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) throw new Error(data.error ?? "Couldn't send. Try again.")
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send. Try again.")
    } finally {
      setSending(false)
    }
  }

  const next = () => {
    if (!canContinue || sending) return
    if (isLast) {
      void submit()
      return
    }
    setIndex((i) => i + 1)
  }

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault()
        next()
      }}
    >
      <div className={styles.progress} aria-hidden>
        {steps.map((s, i) => (
          <span key={s._key} data-done={i <= index || undefined} />
        ))}
      </div>
      <p className={styles.stepLabel}>
        {String(index + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')} — {step.label}
      </p>

      <fieldset className={styles.fieldset}>
        <legend className={styles.question}>{step.question}</legend>

        {step.inputType === 'choice' ? (
          <div className={styles.options}>
            {step.options?.map((opt) => (
              <label key={opt} className={styles.option}>
                <input type="radio" name={step.key} value={opt} checked={value === opt} onChange={() => set(opt)} />
                <span>{opt}</span>
                <span aria-hidden className={styles.arrow}>
                  →
                </span>
              </label>
            ))}
          </div>
        ) : step.inputType === 'textarea' ? (
          <textarea className={styles.input} rows={6} value={value} placeholder={step.placeholder} onChange={(e) => set(e.target.value)} />
        ) : (
          <input
            className={styles.input}
            type={step.inputType === 'email' ? 'email' : 'text'}
            value={value}
            placeholder={step.placeholder}
            onChange={(e) => set(e.target.value)}
          />
        )}
      </fieldset>

      {/* Honeypot — hidden from people, bots fill it in */}
      <input ref={honeypot} className={styles.honeypot} name="website" tabIndex={-1} autoComplete="off" aria-hidden />

      <div className={styles.buttons}>
        <button type="button" className={styles.pill} disabled={index === 0 || sending} onClick={() => setIndex((i) => i - 1)}>
          ← Back
        </button>
        <button type="submit" className={`${styles.pill} ${styles.primary}`} disabled={!canContinue || sending}>
          {isLast ? (sending ? 'Sending…' : 'Send') : 'Next'} →
        </button>
      </div>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </form>
  )
}
