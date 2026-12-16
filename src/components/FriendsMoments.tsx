import { useCallback, useEffect, useRef, useState } from 'react'
import { friendLinks } from '../data/links.js'
import { useI18n } from '../i18n/index.tsx'

interface MomentItem {
  id: string
  title: string
  link: string
  date: number
  excerpt: string
  author: string
  avatar?: string
}

interface LoadResult {
  items: MomentItem[]
  failed: number
}

interface CacheEntry extends LoadResult {
  ts: number
}

interface ParsedItem {
  title: string
  link: string
  date: number
  excerpt: string
}

const CACHE_KEY = 'friends_moments_v1'
const CACHE_TTL = 30 * 60 * 1000
const MAX_ITEMS_PER_FEED = 10
const MAX_ITEMS_TOTAL = 60

// 部分站点的 RSS 没有 CORS 头，前端直连会被浏览器拦下，退回公共代理
const withProxy = (url: string) =>
  `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`

const feedSources = friendLinks.filter((link) => link.rss)

function childByLocalName(el: Element, name: string): Element | null {
  for (let node = el.firstElementChild; node; node = node.nextElementSibling) {
    if (node.localName === name) return node
  }
  return null
}

function childText(el: Element, name: string): string {
  return childByLocalName(el, name)?.textContent?.trim() ?? ''
}

function stripTags(html: string): string {
  if (!html) return ''
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html')
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim()
}

function toExcerpt(raw: string): string {
  const clean = stripTags(raw)
  return clean.length > 120 ? `${clean.slice(0, 120).trimEnd()}…` : clean
}

function parseDate(value: string): number {
  if (!value) return 0
  const ts = Date.parse(value)
  return Number.isNaN(ts) ? 0 : ts
}

function parseRssItem(el: Element): ParsedItem {
  const linkEl = childByLocalName(el, 'link')
  const link = (
    linkEl?.textContent?.trim() ||
    linkEl?.getAttribute('href') ||
    childText(el, 'guid')
  ).trim()
  const rawDate = childText(el, 'pubDate') || childText(el, 'date')
  const rawDesc =
    childText(el, 'description') || childText(el, 'encoded') || childText(el, 'summary')
  return {
    title: stripTags(childText(el, 'title')),
    link,
    date: parseDate(rawDate),
    excerpt: toExcerpt(rawDesc),
  }
}

function parseAtomEntry(el: Element): ParsedItem {
  let link = ''
  for (const node of Array.from(el.children)) {
    if (node.localName !== 'link') continue
    const rel = node.getAttribute('rel')
    if (!rel || rel === 'alternate') {
      link = node.getAttribute('href') ?? node.textContent?.trim() ?? ''
      break
    }
  }
  if (!link) {
    for (const node of Array.from(el.children)) {
      if (node.localName === 'link') {
        link = node.getAttribute('href') ?? node.textContent?.trim() ?? ''
        break
      }
    }
  }
  const rawDate = childText(el, 'published') || childText(el, 'updated')
  const rawDesc = childText(el, 'summary') || childText(el, 'content')
  return {
    title: stripTags(childText(el, 'title')),
    link,
    date: parseDate(rawDate),
    excerpt: toExcerpt(rawDesc),
  }
}

function parseFeed(xml: string): ParsedItem[] {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (doc.getElementsByTagName('parsererror').length > 0) return []
  const items: ParsedItem[] = []
  for (const el of Array.from(doc.getElementsByTagName('item'))) {
    items.push(parseRssItem(el))
  }
  for (const el of Array.from(doc.getElementsByTagName('entry'))) {
    items.push(parseAtomEntry(el))
  }
  return items.filter((item) => item.title || item.link)
}

async function fetchWithTimeout(url: string, timeoutMs: number): Promise<string> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.text()
  } finally {
    window.clearTimeout(timer)
  }
}

async function loadFeedItems(feedUrl: string): Promise<ParsedItem[]> {
  try {
    const direct = await fetchWithTimeout(feedUrl, 8000)
    const parsed = parseFeed(direct)
    if (parsed.length > 0) return parsed
  } catch {
    /* 直连失败（常见原因是 CORS），走代理重试 */
  }
  const proxied = await fetchWithTimeout(withProxy(feedUrl), 15000)
  return parseFeed(proxied)
}

async function loadMoments(): Promise<LoadResult> {
  const results = await Promise.allSettled(
    feedSources.map(async (source) => {
      const parsed = await loadFeedItems(source.rss as string)
      return parsed.slice(0, MAX_ITEMS_PER_FEED).map<MomentItem>((item, index) => ({
        id: `${source.url}|${index}|${item.link || item.title}`,
        title: item.title || source.name,
        link: item.link || source.url,
        date: item.date,
        excerpt: item.excerpt,
        author: source.name,
        avatar: source.avatar,
      }))
    }),
  )

  const items: MomentItem[] = []
  let failed = 0
  for (const result of results) {
    if (result.status === 'fulfilled') items.push(...result.value)
    else failed += 1
  }
  items.sort((a, b) => b.date - a.date)
  return { items: items.slice(0, MAX_ITEMS_TOTAL), failed }
}

function readCache(): CacheEntry | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as CacheEntry
    if (!data || !Array.isArray(data.items)) return null
    if (Date.now() - data.ts > CACHE_TTL) return null
    return data
  } catch {
    return null
  }
}

function formatDate(ts: number): string {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`
}

function formatTime(ts: number): string {
  const d = new Date(ts)
  return `${formatDate(ts)} ${String(d.getHours()).padStart(2, '0')}:${String(
    d.getMinutes(),
  ).padStart(2, '0')}`
}

export function FriendsMoments() {
  const { t } = useI18n()
  const [items, setItems] = useState<MomentItem[]>([])
  const [failed, setFailed] = useState(0)
  const [updatedAt, setUpdatedAt] = useState(0)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const requestRef = useRef(0)

  const load = useCallback(async (force: boolean) => {
    const requestId = ++requestRef.current

    if (!force) {
      const cached = readCache()
      if (cached) {
        setItems(cached.items)
        setFailed(cached.failed)
        setUpdatedAt(cached.ts)
        setLoading(false)
        return
      }
      setLoading(true)
    } else {
      setRefreshing(true)
    }

    try {
      const result = await loadMoments()
      if (requestId !== requestRef.current) return
      const ts = Date.now()
      setItems(result.items)
      setFailed(result.failed)
      setUpdatedAt(ts)
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ ...result, ts }))
      } catch {
        /* 忽略缓存写入失败 */
      }
    } catch {
      if (requestId !== requestRef.current) return
      setFailed(feedSources.length)
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false)
        setRefreshing(false)
      }
    }
  }, [])

  useEffect(() => {
    void load(false)
  }, [load])

  return (
    <div className="friends-moments">
      <div className="moments-toolbar">
        <p className="section-desc">{t('momentsDesc')}</p>
        <button
          type="button"
          className="btn btn-secondary moments-refresh"
          onClick={() => void load(true)}
          disabled={loading || refreshing}
        >
          {refreshing ? t('momentsRefreshing') : t('momentsRefresh')}
        </button>
      </div>

      {loading ? (
        <p className="moments-state">{t('momentsLoading')}</p>
      ) : items.length === 0 ? (
        <p className="moments-state">{t('momentsEmpty')}</p>
      ) : (
        <div className="moments-list">
          {items.map((item) => (
            <article key={item.id} className="card moment-card reveal">
              {item.avatar ? (
                <img
                  className="moment-avatar"
                  src={item.avatar}
                  alt={item.author}
                  loading="lazy"
                />
              ) : (
                <div className="moment-avatar moment-avatar-fallback">
                  {item.author.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="moment-main">
                <div className="moment-meta">
                  <span className="moment-author">{item.author}</span>
                  {item.date > 0 && (
                    <time dateTime={new Date(item.date).toISOString()}>
                      {formatDate(item.date)}
                    </time>
                  )}
                </div>
                <a
                  className="moment-title"
                  href={item.link}
                  target="_blank"
                  rel="noreferrer"
                >
                  {item.title}
                </a>
                {item.excerpt && <p className="moment-excerpt">{item.excerpt}</p>}
              </div>
            </article>
          ))}
        </div>
      )}

      {(updatedAt > 0 || failed > 0) && (
        <p className="moments-footnote">
          {updatedAt > 0 && t('momentsUpdated', { time: formatTime(updatedAt) })}
          {failed > 0 &&
            `${updatedAt > 0 ? ' · ' : ''}${t('momentsFailed', { count: failed })}`}
        </p>
      )}
    </div>
  )
}
