/**
 * Small in-memory rate limit: `limit` hits per `windowMs` per key (e.g. IP).
 * Per server instance only — on Vercel each instance keeps its own count, so this stops
 * casual abuse, not a determined attack. Swap for Upstash/Vercel KV if that's ever needed.
 */
const hits = new Map<string, number[]>()

export function rateLimited(key: string, limit: number, windowMs: number) {
  const now = Date.now()
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
  if (recent.length >= limit) {
    hits.set(key, recent)
    return true
  }
  recent.push(now)
  hits.set(key, recent)
  // keep the map from growing forever
  if (hits.size > 5000) hits.clear()
  return false
}

export function clientIp(req: Request) {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown'
}
