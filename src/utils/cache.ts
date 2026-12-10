interface CacheEnvelope<T> {
  ts: number
  data: T
}

export function readCache<T>(key: string, ttlMs: number, allowStale = false): T | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CacheEnvelope<T>
    if (!allowStale && Date.now() - parsed.ts > ttlMs) return null
    return parsed.data
  } catch {
    return null
  }
}

export function writeCache<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return
  try {
    const payload: CacheEnvelope<T> = { ts: Date.now(), data }
    localStorage.setItem(key, JSON.stringify(payload))
  } catch {
    // ignore quota errors
  }
}
