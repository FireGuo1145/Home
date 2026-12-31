import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useNavigate } from 'react-router'
import { ArrowUpRightIcon, BlogIcon, GitBranchIcon, GithubIcon, SearchIcon } from './Icons.tsx'
import { fetchFeaturedRepos, fetchUserOtherRepos } from '../data/repos.ts'
import { allPosts, getPostBySlug, type BlogPost } from '../data/posts.ts'
import { readCache, writeCache } from '../utils/cache.ts'
import { useI18n } from '../i18n/index.tsx'

const FIRETEA_CACHE_KEY = 'firetea_repos_v1'
const REPO_TTL_MS = 60 * 60 * 1000 // 1 小时

interface FireTeaRepo {
  id: number
  name: string
  full_name: string
  description?: string
  html_url: string
  language?: string
  stars_count?: number
  updated_at?: string
}

interface SearchItem {
  id: string
  slug?: string
  source: 'blog' | 'github' | 'repo'
  title: string
  url: string
  excerpt: string
  excerptHtml?: string
  exactMatchText?: string
  plainText?: string
  meta?: string
}

interface PagefindSubResult {
  title: string
  url: string
  excerpt: string
}

interface PagefindResultData {
  url: string
  excerpt: string
  meta?: {
    title?: string
    slug?: string
  }
  sub_results?: PagefindSubResult[]
}

interface PagefindSearchResult {
  id: string
  data: () => Promise<PagefindResultData>
}

interface PagefindModule {
  init?: () => Promise<void>
  search: (query: string) => Promise<{ results: PagefindSearchResult[] }>
}

let cachedItems: SearchItem[] | null = null
let pagefindPromise: Promise<PagefindModule | null> | null = null

function loadPagefind(): Promise<PagefindModule | null> {
  if (typeof window === 'undefined') return Promise.resolve(null)
  if (!pagefindPromise) {
    const pagefindPath = '/pagefind/pagefind.js'
    pagefindPromise = (import(/* @vite-ignore */ pagefindPath) as Promise<PagefindModule>)
      .then(async (mod) => {
        if (!mod || typeof mod.search !== 'function') return null
        if (typeof mod.init === 'function') {
          await mod.init()
        }
        return mod
      })
      .catch(() => null)
  }
  return pagefindPromise
}

function normalizeInternalUrl(rawUrl: string): string {
  const hashIdx = rawUrl.indexOf('#')
  const pathPart = hashIdx >= 0 ? rawUrl.slice(0, hashIdx) : rawUrl
  const hashPart = hashIdx >= 0 ? rawUrl.slice(hashIdx) : ''
  const normalizedPath =
    pathPart.length > 1 ? pathPart.replace(/\/index\.html$/, '').replace(/\/+$/, '') : pathPart
  return `${normalizedPath || '/'}${hashPart}`
}

function formatPostMeta(post: BlogPost): string {
  return [...post.categories, ...post.tags.map((t) => `#${t}`), post.date]
    .filter(Boolean)
    .join(' · ')
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ')
}

function findExactRange(
  text: string,
  query: string,
): { start: number; end: number } | null {
  const q = query.trim().toLowerCase()
  if (!q) return null
  const lower = text.toLowerCase()

  const exactIdx = lower.indexOf(q)
  if (exactIdx !== -1) {
    return { start: exactIdx, end: exactIdx + q.length }
  }

  const compactQ = q.replace(/\s+/g, '')
  if (compactQ.length >= 2) {
    const indexMap: number[] = []
    let compactText = ''
    for (let i = 0; i < lower.length; i++) {
      const ch = lower[i]
      if (!/\s/.test(ch)) {
        compactText += ch
        indexMap.push(i)
      }
    }
    const compactIdx = compactText.indexOf(compactQ)
    if (compactIdx !== -1) {
      return {
        start: indexMap[compactIdx],
        end: indexMap[compactIdx + compactQ.length - 1] + 1,
      }
    }
  }

  return null
}

function buildSnippetFromRange(
  text: string,
  start: number,
  end: number,
): { snippet: string; matchedText: string } {
  const matchLen = end - start
  const contextBefore = matchLen > 60 ? 18 : 34
  const contextAfter = matchLen > 60 ? 24 : 70
  const sliceStart = Math.max(0, start - contextBefore)
  const sliceEnd = Math.min(text.length, end + contextAfter)
  const prefix = sliceStart > 0 ? '…' : ''
  const suffix = sliceEnd < text.length ? '…' : ''
  return {
    snippet: `${prefix}${text.slice(sliceStart, sliceEnd).trim()}${suffix}`,
    matchedText: text.slice(start, end),
  }
}

function buildTermsSnippet(text: string, query: string): string {
  if (!text) return ''
  const terms = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
  if (terms.length === 0) return text.slice(0, 120)
  const lower = text.toLowerCase()
  let firstIdx = -1
  for (const term of terms) {
    const idx = lower.indexOf(term)
    if (idx !== -1 && (firstIdx === -1 || idx < firstIdx)) {
      firstIdx = idx
    }
  }
  if (firstIdx === -1) return text.slice(0, 120)
  const start = Math.max(0, firstIdx - 34)
  const end = Math.min(text.length, firstIdx + 96)
  const prefix = start > 0 ? '…' : ''
  const suffix = end < text.length ? '…' : ''
  return `${prefix}${text.slice(start, end).trim()}${suffix}`
}

function searchPostsExact(blogItems: SearchItem[], query: string): SearchItem[] {
  const trimmed = query.trim()
  if (!trimmed) return blogItems.slice(0, 5)
  const terms = trimmed.toLowerCase().split(/\s+/).filter(Boolean)

  const scored: { item: SearchItem; score: number }[] = []
  for (const item of blogItems) {
    const bodyText = item.plainText ?? item.excerpt
    const titleExact = findExactRange(item.title, trimmed)
    const metaExact = item.meta ? findExactRange(item.meta, trimmed) : null
    const bodyExact = findExactRange(bodyText, trimmed)

    if (titleExact || metaExact || bodyExact) {
      let score = 0
      if (titleExact) score += 100
      if (metaExact) score += 40
      if (bodyExact) score += 60

      const snippetData = bodyExact
        ? buildSnippetFromRange(bodyText, bodyExact.start, bodyExact.end)
        : null

      scored.push({
        item: {
          ...item,
          excerpt: snippetData ? snippetData.snippet : item.excerpt,
          exactMatchText: snippetData?.matchedText,
        },
        score,
      })
      continue
    }

    if (terms.length > 1) {
      const titleLower = item.title.toLowerCase()
      const metaLower = (item.meta ?? '').toLowerCase()
      const bodyLower = bodyText.toLowerCase()
      const matchedAll = terms.every(
        (term) =>
          titleLower.includes(term) || metaLower.includes(term) || bodyLower.includes(term),
      )
      if (!matchedAll) continue

      let score = 0
      for (const term of terms) {
        if (titleLower.includes(term)) score += 12
        if (metaLower.includes(term)) score += 6
        if (bodyLower.includes(term)) score += 3
      }

      scored.push({
        item: {
          ...item,
          excerpt: buildTermsSnippet(bodyText, trimmed),
        },
        score,
      })
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map((entry) => entry.item)
}

async function fetchBlogItems(): Promise<SearchItem[]> {
  return allPosts.map((p) => ({
    id: `blog-${p.slug}`,
    slug: p.slug,
    source: 'blog' as const,
    title: p.title,
    url: p.permalink,
    excerpt: p.excerpt,
    plainText: p.plainText,
    meta: formatPostMeta(p),
  }))
}

async function fetchGitHubProjectItems(): Promise<SearchItem[]> {
  const [featuredRes, otherRes] = await Promise.allSettled([
    fetchFeaturedRepos(),
    fetchUserOtherRepos(),
  ])
  const all = [
    ...(featuredRes.status === 'fulfilled' ? featuredRes.value : []),
    ...(otherRes.status === 'fulfilled' ? otherRes.value : []),
  ]
  return all.map((r) => {
    const parts = [r.language, r.stars !== undefined ? `★ ${r.stars}` : ''].filter(Boolean)
    return {
      id: `gh-${r.fullName}`,
      source: 'github' as const,
      title: r.fullName,
      url: r.url,
      excerpt: r.description,
      meta: parts.join(' · '),
    }
  })
}

async function fetchRepoItems(): Promise<SearchItem[]> {
  let repos = readCache<FireTeaRepo[]>(FIRETEA_CACHE_KEY, REPO_TTL_MS) ?? []
  if (repos.length === 0) {
    try {
      const res = await fetch('https://repo.fireguo.com/api/v1/repos/search?limit=50')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = (await res.json()) as { data?: FireTeaRepo[] }
      repos = data.data ?? []
    } catch (err) {
      const stale = readCache<FireTeaRepo[]>(FIRETEA_CACHE_KEY, REPO_TTL_MS, true)
      if (stale) repos = stale
      else throw err
    }
    if (repos.length > 0) writeCache(FIRETEA_CACHE_KEY, repos)
  }

  return repos.map((r) => {
    const parts = [r.language, r.stars_count ? `★ ${r.stars_count}` : ''].filter(Boolean)
    return {
      id: `repo-${r.id}`,
      source: 'repo' as const,
      title: r.full_name || r.name,
      url: r.html_url,
      excerpt: r.description || '',
      meta: parts.join(' · '),
    }
  })
}

async function loadAllSources(): Promise<SearchItem[]> {
  if (cachedItems) return cachedItems
  const [blogRes, ghRes, repoRes] = await Promise.allSettled([
    fetchBlogItems(),
    fetchGitHubProjectItems(),
    fetchRepoItems(),
  ])
  const merged: SearchItem[] = [
    ...(blogRes.status === 'fulfilled' ? blogRes.value : []),
    ...(ghRes.status === 'fulfilled' ? ghRes.value : []),
    ...(repoRes.status === 'fulfilled' ? repoRes.value : []),
  ]
  if (merged.length === 0) {
    throw new Error('All sources failed')
  }
  cachedItems = merged
  return merged
}

function HighlightText({
  text,
  query,
  exactPhrase,
}: {
  text: string
  query: string
  exactPhrase?: string
}) {
  if (exactPhrase) {
    const idx = text.toLowerCase().indexOf(exactPhrase.toLowerCase())
    if (idx !== -1) {
      return (
        <>
          <span>{text.slice(0, idx)}</span>
          <mark className="search-highlight">{text.slice(idx, idx + exactPhrase.length)}</mark>
          <span>{text.slice(idx + exactPhrase.length)}</span>
        </>
      )
    }
  }

  const terms = query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (terms.length === 0) return <>{text}</>
  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'))
  const lowerTerms = new Set(terms.map((t) => t.toLowerCase()))
  return (
    <>
      {parts.map((part, i) =>
        lowerTerms.has(part.toLowerCase()) ? (
          <mark key={i} className="search-highlight">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  )
}

function PagefindExcerpt({ html }: { html: string }) {
  const parts = html.split(/(<mark>[\s\S]*?<\/mark>)/gi)
  return (
    <>
      {parts.map((part, i) => {
        const markMatch = part.match(/^<mark>([\s\S]*?)<\/mark>$/i)
        if (markMatch) {
          return (
            <mark key={i} className="search-highlight">
              {decodeHtmlEntities(markMatch[1])}
            </mark>
          )
        }
        return <span key={i}>{decodeHtmlEntities(part)}</span>
      })}
    </>
  )
}

interface SearchModalProps {
  open: boolean
  onClose: () => void
  triggerRef?: RefObject<HTMLButtonElement | null>
}

const SEARCH_EASING = 'cubic-bezier(0.76, 0, 0.24, 1)'

export function SearchModal({ open, onClose, triggerRef }: SearchModalProps) {
  const navigate = useNavigate()
  const { t } = useI18n()
  const [mounted, setMounted] = useState(open)
  const [closing, setClosing] = useState(false)
  const [query, setQuery] = useState('')
  const [items, setItems] = useState<SearchItem[]>(cachedItems ?? [])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [activeIdx, setActiveIdx] = useState(0)
  const [pagefindState, setPagefindState] = useState<{
    query: string
    items: SearchItem[]
  } | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const backdropRef = useRef<HTMLDivElement | null>(null)
  const modalRef = useRef<HTMLDivElement | null>(null)
  const activeAnimRef = useRef<Animation | null>(null)

  useEffect(() => {
    if (open) {
      setMounted(true)
      setClosing(false)
    } else if (mounted) {
      setClosing(true)
    }
  }, [open, mounted])

  // 打开：第 1 拍保持单行搜索条飞到中央 -> 第 2 拍向下展开结果面板
  // 关闭：第 1 拍向上收拢成单行搜索条 -> 第 2 拍飞回顶栏原位
  useLayoutEffect(() => {
    const modal = modalRef.current
    const backdrop = backdropRef.current
    const trigger = triggerRef?.current ?? null
    if (!mounted || !modal) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const getMetrics = () => {
      const toRect = modal.getBoundingClientRect()
      const headerEl = modal.querySelector<HTMLElement>('.search-modal-header')
      const headerH = headerEl ? Math.ceil(headerEl.getBoundingClientRect().height) : 54
      const collapsedBottom = Math.max(0, Math.round(toRect.height - headerH))
      const barClipPill = `inset(0px 0px ${collapsedBottom}px 0px round 9999px)`
      const barClipCard = `inset(0px 0px ${collapsedBottom}px 0px round 24px)`
      const openClip = 'inset(0px 0px 0px 0px round 24px)'

      let fromTransform = 'translate3d(0, -28px, 0) scale(0.92)'
      if (trigger) {
        const fromRect = trigger.getBoundingClientRect()
        if (fromRect.width > 0 && toRect.width > 0) {
          const dx = fromRect.left - toRect.left
          const dy = fromRect.top - toRect.top
          const sx = Math.max(0.35, fromRect.width / toRect.width)
          const sy = Math.max(0.65, fromRect.height / Math.max(1, headerH))
          fromTransform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`
        }
      }

      return { fromTransform, barClipPill, barClipCard, openClip }
    }

    activeAnimRef.current?.cancel()
    activeAnimRef.current = null

    if (!closing) {
      trigger?.classList.add('is-morphing')
      if (reducedMotion) return

      const { fromTransform, barClipPill, barClipCard, openClip } = getMetrics()
      backdrop?.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 320,
        easing: 'ease-out',
        fill: 'forwards',
      })
      const anim = modal.animate(
        [
          {
            offset: 0,
            transform: fromTransform,
            clipPath: barClipPill,
            opacity: 0.9,
            easing: SEARCH_EASING,
          },
          {
            offset: 0.54,
            transform: 'translate3d(0, 0, 0) scale(1, 1)',
            clipPath: barClipCard,
            opacity: 1,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          },
          {
            offset: 1,
            transform: 'translate3d(0, 0, 0) scale(1, 1)',
            clipPath: openClip,
            opacity: 1,
          },
        ],
        {
          duration: 580,
          fill: 'forwards',
        },
      )
      activeAnimRef.current = anim
      return () => {
        anim.cancel()
      }
    }

    // Closing: 先向上收拢成单行，再飞回顶栏
    if (reducedMotion) {
      trigger?.classList.remove('is-morphing')
      setMounted(false)
      setClosing(false)
      return
    }

    const { fromTransform, barClipPill, barClipCard, openClip } = getMetrics()
    backdrop?.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 380,
      easing: 'ease-in',
      fill: 'forwards',
    })
    const anim = modal.animate(
      [
        {
          offset: 0,
          transform: 'translate3d(0, 0, 0) scale(1, 1)',
          clipPath: openClip,
          opacity: 1,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        },
        {
          offset: 0.42,
          transform: 'translate3d(0, 0, 0) scale(1, 1)',
          clipPath: barClipCard,
          opacity: 1,
          easing: SEARCH_EASING,
        },
        {
          offset: 1,
          transform: fromTransform,
          clipPath: barClipPill,
          opacity: 0.65,
        },
      ],
      {
        duration: 440,
        fill: 'forwards',
      },
    )
    activeAnimRef.current = anim
    anim.onfinish = () => {
      trigger?.classList.remove('is-morphing')
      setMounted(false)
      setClosing(false)
    }
    return () => {
      anim.cancel()
    }
  }, [mounted, closing, triggerRef])

  useEffect(() => {
    const trigger = triggerRef?.current
    return () => {
      trigger?.classList.remove('is-morphing')
    }
  }, [triggerRef])

  const blogSourceItems = useMemo(
    () => items.filter((i) => i.source === 'blog'),
    [items],
  )

  useEffect(() => {
    const trimmed = query.trim()
    if (!open || !trimmed) return

    let cancelled = false
    const timer = window.setTimeout(() => {
      void loadPagefind().then(async (pf) => {
        if (cancelled || !pf) return
        try {
          const searchRes = await pf.search(trimmed)
          if (cancelled) return
          const topResults = await Promise.all(
            searchRes.results.slice(0, 12).map((r) => r.data()),
          )
          if (cancelled) return

          const mapped: SearchItem[] = topResults.map((data, idx) => {
            const subWithAnchor = data.sub_results?.find((s) => s.url.includes('#'))
            const rawUrl = subWithAnchor?.url || data.url
            const url = normalizeInternalUrl(rawUrl)
            const slugFromUrl = url.startsWith('/archives/')
              ? url.slice('/archives/'.length).split('#')[0]
              : ''
            const post = getPostBySlug(data.meta?.slug || slugFromUrl)

            return {
              id: `pf-${post?.slug ?? idx}-${url}`,
              slug: post?.slug,
              source: 'blog' as const,
              title: post?.title || data.meta?.title || url,
              url: post ? `${post.permalink}${url.includes('#') ? url.slice(url.indexOf('#')) : ''}` : url,
              excerpt: '',
              excerptHtml: subWithAnchor?.excerpt || data.excerpt,
              meta: post ? formatPostMeta(post) : undefined,
            }
          })
          setPagefindState({ query: trimmed, items: mapped })
        } catch {
          // 保持回退检索结果
        }
      })
    }, 100)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [open, query])

  const { blogResults, githubResults, repoResults, flatResults } = useMemo(() => {
    const trimmed = query.trim()
    const q = trimmed.toLowerCase()
    const match = (item: SearchItem) =>
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.excerpt.toLowerCase().includes(q) ||
      (item.meta?.toLowerCase().includes(q) ?? false)

    const pagefindBlogs = pagefindState?.query === trimmed ? pagefindState.items : []
    const slicedBlogs = !q
      ? blogSourceItems.slice(0, 5)
      : (() => {
          const exactMatches = searchPostsExact(blogSourceItems, trimmed)
          if (pagefindBlogs.length === 0) return exactMatches

          const pfBySlug = new Map<string, SearchItem>()
          for (const item of pagefindBlogs) {
            if (item.slug) pfBySlug.set(item.slug, item)
          }

          const seen = new Set<string>()
          const merged: SearchItem[] = []

          for (const exact of exactMatches) {
            const key = exact.slug ?? exact.url
            seen.add(key)
            const pf = exact.slug ? pfBySlug.get(exact.slug) : undefined
            merged.push(
              pf && pf.url.includes('#')
                ? { ...exact, url: pf.url }
                : exact,
            )
          }

          for (const pf of pagefindBlogs) {
            const key = pf.slug ?? pf.url
            if (seen.has(key)) continue
            seen.add(key)
            merged.push(pf)
          }

          return merged.slice(0, 12)
        })()

    const ghs = items.filter((i) => i.source === 'github' && match(i))
    const repos = items.filter((i) => i.source === 'repo' && match(i))

    const slicedGhs = q ? ghs : ghs.slice(0, 5)
    const slicedRepos = q ? repos : repos.slice(0, 4)

    return {
      blogResults: slicedBlogs,
      githubResults: slicedGhs,
      repoResults: slicedRepos,
      flatResults: [...slicedBlogs, ...slicedGhs, ...slicedRepos],
    }
  }, [items, blogSourceItems, pagefindState, query])

  useEffect(() => {
    setActiveIdx(0)
  }, [query, open])

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20)
    void loadPagefind()

    if (!cachedItems) {
      setLoading(true)
      setError(false)
      loadAllSources()
        .then((list) => {
          setItems(list)
          setLoading(false)
        })
        .catch(() => {
          setError(true)
          setLoading(false)
        })
    }

    return () => window.clearTimeout(timer)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIdx((prev) => (flatResults.length ? (prev + 1) % flatResults.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIdx((prev) =>
          flatResults.length ? (prev - 1 + flatResults.length) % flatResults.length : 0,
        )
      } else if (e.key === 'Enter' && flatResults[activeIdx]) {
        e.preventDefault()
        const target = flatResults[activeIdx]
        if (target.url.startsWith('/')) {
          navigate(target.url)
        } else {
          window.open(target.url, '_blank', 'noopener,noreferrer')
        }
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose, flatResults, activeIdx, navigate])

  if (!mounted) return null

  return (
    <div
      ref={backdropRef}
      className={`search-modal-backdrop${closing ? ' is-closing' : ''}`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="聚合搜索"
    >
      <div
        ref={modalRef}
        className={`search-modal${closing ? ' is-closing' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="search-modal-header">
          <span className="search-modal-icon" aria-hidden="true">
            <SearchIcon size={18} />
          </span>
          <input
            ref={inputRef}
            type="text"
            className="search-modal-input"
            placeholder={t('searchModalPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="search-modal-esc" onClick={onClose}>
            Esc
          </button>
        </div>

        <div className="search-modal-body">
          {loading && <div className="search-modal-empty">{t('searchLoading')}</div>}

          {!loading && error && (
            <div className="search-modal-empty">{t('searchError')}</div>
          )}

          {!loading && !error && flatResults.length === 0 && (
            <div className="search-modal-empty">{t('searchEmpty', { q: query })}</div>
          )}

          {!loading && !error && blogResults.length > 0 && (
            <div className="search-group">
              <div className="search-group-title">{t('searchGroupBlog')}</div>
              {blogResults.map((item, idx) => (
                <a
                  key={item.id}
                  href={item.url}
                  className={`search-row${activeIdx === idx ? ' active' : ''}`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={(e) => {
                    e.preventDefault()
                    navigate(item.url)
                    onClose()
                  }}
                >
                  <span className="search-row-icon">
                    <BlogIcon size={16} />
                  </span>
                  <div className="search-row-content">
                    <div className="search-row-title">
                      <HighlightText text={item.title} query={query} />
                    </div>
                    {query.trim() && (item.excerptHtml || item.excerpt) && (
                      <div className="search-row-excerpt">
                        {item.excerptHtml ? (
                          <PagefindExcerpt html={item.excerptHtml} />
                        ) : (
                          <HighlightText
                            text={item.excerpt}
                            query={query}
                            exactPhrase={item.exactMatchText}
                          />
                        )}
                      </div>
                    )}
                    {item.meta && <div className="search-row-meta">{item.meta}</div>}
                  </div>
                  <span className="search-row-arrow">
                    <ArrowUpRightIcon size={15} />
                  </span>
                </a>
              ))}
            </div>
          )}

          {!loading && !error && githubResults.length > 0 && (
            <div className="search-group">
              <div className="search-group-title">GitHub 项目</div>
              {githubResults.map((item, idx) => {
                const flatIndex = blogResults.length + idx
                return (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className={`search-row${activeIdx === flatIndex ? ' active' : ''}`}
                    onMouseEnter={() => setActiveIdx(flatIndex)}
                    onClick={onClose}
                  >
                    <span className="search-row-icon">
                      <GithubIcon size={16} />
                    </span>
                    <div className="search-row-content">
                      <div className="search-row-title">
                        <HighlightText text={item.title} query={query} />
                      </div>
                      {(item.excerpt || item.meta) && (
                        <div className="search-row-meta">
                          {[item.excerpt, item.meta].filter(Boolean).join(' · ')}
                        </div>
                      )}
                    </div>
                    <span className="search-row-arrow">
                      <ArrowUpRightIcon size={15} />
                    </span>
                  </a>
                )
              })}
            </div>
          )}

          {!loading && !error && repoResults.length > 0 && (
            <div className="search-group">
              <div className="search-group-title">FireTea 仓库</div>
              {repoResults.map((item, idx) => {
                const flatIndex = blogResults.length + githubResults.length + idx
                return (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className={`search-row${activeIdx === flatIndex ? ' active' : ''}`}
                    onMouseEnter={() => setActiveIdx(flatIndex)}
                    onClick={onClose}
                  >
                    <span className="search-row-icon">
                      <GitBranchIcon size={16} />
                    </span>
                    <div className="search-row-content">
                      <div className="search-row-title">
                        <HighlightText text={item.title} query={query} />
                      </div>
                      {(item.excerpt || item.meta) && (
                        <div className="search-row-meta">
                          {[item.excerpt, item.meta].filter(Boolean).join(' · ')}
                        </div>
                      )}
                    </div>
                    <span className="search-row-arrow">
                      <ArrowUpRightIcon size={15} />
                    </span>
                  </a>
                )
              })}
            </div>
          )}
        </div>

        <div className="search-modal-footer">
          <span className="search-footer-hint">
            <kbd>↑</kbd>
            <kbd>↓</kbd> {t('searchNavHint')}
          </span>
          <span className="search-footer-hint">
            <kbd>↵</kbd> {t('searchSelectHint')}
          </span>
        </div>
      </div>
    </div>
  )
}
