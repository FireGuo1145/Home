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

interface FeedSource {
  name: string
  url: string
  avatar?: string
  rss: string
}

interface CacheEntry {
  ts: number
  items: MomentItem[]
}

type FeedCache = Record<string, CacheEntry>

interface ParsedItem {
  title: string
  link: string
  date: number
  excerpt: string
}

const CACHE_KEY = 'friends_moments_v2'
/** 单个订阅源缓存有效期 */
const FEED_TTL = 30 * 60 * 1000
const MAX_ITEMS_PER_FEED = 10
const MAX_ITEMS_TOTAL = 60
const PAGE_SIZE = 10

// 部分站点的 RSS 没有 CORS 头，前端直连会被浏览器拦下，退回公共代理
const withProxy = (url: string) =>
  `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`

const feedSources: FeedSource[] = friendLinks
  .filter((link) => Boolean(link.rss))
  .map((link) => ({
    name: link.name,
    url: link.url,
    avatar: link.avatar,
    rss: link.rss as string,
  }))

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

function sortAndLimit(items: MomentItem[]): MomentItem[] {
  const seen = new Set<string>()
  const unique: MomentItem[] = []
  for (const item of items) {
    if (seen.has(item.id)) continue
    seen.add(item.id)
    unique.push(item)
  }
  unique.sort((a, b) => b.date - a.date)
  return unique.slice(0, MAX_ITEMS_TOTAL)
}

function readFeedCache(): FeedCache {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return {}
    const data = JSON.parse(raw) as FeedCache
    return data && typeof data === 'object' ? data : {}
  } catch {
    return {}
  }
}

function writeFeedCache(cache: FeedCache) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache))
  } catch {
    /* 忽略缓存写入失败 */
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
  const [page, setPage] = useState(1)
  const requestRef = useRef(0)
  const rootRef = useRef<HTMLDivElement | null>(null)

  const load = useCallback(async (force: boolean) => {
    const requestId = ++requestRef.current
    const cache = readFeedCache()
    const now = Date.now()
    const perSource = new Map<string, MomentItem[]>()
    const targets: FeedSource[] = []
    let latestTs = 0

    // 先用缓存渲染（30 分钟内视为新鲜，过期的也先展示再后台刷新）
    for (const source of feedSources) {
      const entry = cache[source.url]
      if (entry && Array.isArray(entry.items)) {
        perSource.set(source.url, entry.items)
        latestTs = Math.max(latestTs, entry.ts)
      }
      const fresh = Boolean(entry) && now - entry.ts <= FEED_TTL
      if (force || !fresh) targets.push(source)
    }

    if (perSource.size > 0) {
      setItems(sortAndLimit([...perSource.values()].flat()))
      setUpdatedAt(latestTs)
      setLoading(false)
    } else if (!force) {
      setLoading(true)
    }
    if (force) setRefreshing(true)

    if (targets.length === 0) {
      setFailed(0)
      setRefreshing(false)
      return
    }

    const results = await Promise.allSettled(
      targets.map(async (source) => {
        const parsed = await loadFeedItems(source.rss)
        const list = parsed.slice(0, MAX_ITEMS_PER_FEED).map<MomentItem>((item, index) => ({
          id: `${source.url}|${index}|${item.link || item.title}`,
          title: item.title || source.name,
          link: item.link || source.url,
          date: item.date,
          excerpt: item.excerpt,
          author: source.name,
          avatar: source.avatar,
        }))
        return { source, list }
      }),
    )

    if (requestId !== requestRef.current) return

    let failedCount = 0
    let fetchedTs = latestTs
    const nextCache: FeedCache = { ...cache }
    results.forEach((result, index) => {
      const source = targets[index]
      if (result.status === 'fulfilled') {
        const ts = Date.now()
        perSource.set(source.url, result.value.list)
        nextCache[source.url] = { ts, items: result.value.list }
        fetchedTs = Math.max(fetchedTs, ts)
      } else {
        failedCount += 1
      }
    })

    writeFeedCache(nextCache)
    setItems(sortAndLimit([...perSource.values()].flat()))
    setFailed(failedCount)
    setUpdatedAt(fetchedTs || Date.now())
    setLoading(false)
    setRefreshing(false)
  }, [])

  useEffect(() => {
    void load(false)
  }, [load])

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const currentItems = items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const goPage = (next: number) => {
    setPage(Math.max(1, Math.min(totalPages, next)))
    rootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="friends-moments" ref={rootRef}>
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
        <>
          <div className="moments-list">
            {currentItems.map((item) => (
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

          {totalPages > 1 && (
            <div className="pagination-bar" aria-label={t('tabMoments')}>
              <button
                type="button"
                className="pagination-btn"
                disabled={currentPage <= 1}
                onClick={() => goPage(currentPage - 1)}
              >
                {t('prevPage')}
              </button>
              <div className="pagination-pages">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                  <button
                    key={num}
                    type="button"
                    className={`pagination-num${currentPage === num ? ' active' : ''}`}
                    onClick={() => goPage(num)}
                  >
                    {num}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="pagination-btn"
                disabled={currentPage >= totalPages}
                onClick={() => goPage(currentPage + 1)}
              >
                {t('nextPage')}
              </button>
            </div>
          )}
        </>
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
