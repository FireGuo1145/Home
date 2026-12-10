import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRightIcon, BlogIcon, GitBranchIcon, GithubIcon, SearchIcon } from './Icons.tsx'
import { fetchFeaturedRepos, fetchUserOtherRepos } from '../data/repos.ts'
import { readCache, writeCache } from '../utils/cache.ts'

const BLOG_CACHE_KEY = 'blog_posts_v1'
const FIRETEA_CACHE_KEY = 'firetea_repos_v1'
const BLOG_TTL_MS = 15 * 60 * 1000 // 15 分钟
const REPO_TTL_MS = 60 * 60 * 1000 // 1 小时

interface HaloPost {
  metadata: { name: string }
  spec: {
    title: string
    publishTime?: string
  }
  status?: {
    permalink?: string
    excerpt?: string
  }
  stats?: {
    visit?: number
  }
  categories?: Array<{
    spec?: { displayName?: string }
  }>
}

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
  source: 'blog' | 'github' | 'repo'
  title: string
  url: string
  excerpt: string
  meta?: string
}

let cachedItems: SearchItem[] | null = null

function formatDate(raw?: string): string {
  if (!raw) return ''
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`
}

async function fetchBlogItems(): Promise<SearchItem[]> {
  let items = readCache<HaloPost[]>(BLOG_CACHE_KEY, BLOG_TTL_MS) ?? []
  if (items.length === 0) {
    try {
      const res = await fetch('/blog-api/posts?size=100')
      if (res.ok) {
        const data = (await res.json()) as { items?: HaloPost[] }
        items = data.items ?? []
      }
    } catch {
      // fallback
    }
    if (items.length === 0) {
      try {
        const direct = await fetch(
          'https://blog.fireguo.com/apis/api.content.halo.run/v1alpha1/posts?size=100',
        )
        if (!direct.ok) throw new Error(`HTTP ${direct.status}`)
        const data = (await direct.json()) as { items?: HaloPost[] }
        items = data.items ?? []
      } catch (err) {
        const stale = readCache<HaloPost[]>(BLOG_CACHE_KEY, BLOG_TTL_MS, true)
        if (stale) items = stale
        else throw err
      }
    }
    if (items.length > 0) writeCache(BLOG_CACHE_KEY, items)
  }

  return items
    .filter((p) => p.spec?.title && p.status?.permalink)
    .map((p) => {
      const permalink = p.status?.permalink ?? ''
      const parts = [
        p.categories?.[0]?.spec?.displayName,
        formatDate(p.spec.publishTime),
        `${p.stats?.visit ?? 0} 阅读`,
      ].filter(Boolean)
      return {
        id: `blog-${p.metadata.name}`,
        source: 'blog' as const,
        title: p.spec.title,
        url: permalink.startsWith('http') ? permalink : `https://blog.fireguo.com${permalink}`,
        excerpt: p.status?.excerpt ?? '',
        meta: parts.join(' · '),
      }
    })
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
      const res = await fetch('/repo-api/repos/search?limit=50')
      if (res.ok) {
        const data = (await res.json()) as { data?: FireTeaRepo[] }
        repos = data.data ?? []
      }
    } catch {
      // fallback
    }
    if (repos.length === 0) {
      try {
        const direct = await fetch('https://repo.fireguo.com/api/v1/repos/search?limit=50')
        if (!direct.ok) throw new Error(`HTTP ${direct.status}`)
        const data = (await direct.json()) as { data?: FireTeaRepo[] }
        repos = data.data ?? []
      } catch (err) {
        const stale = readCache<FireTeaRepo[]>(FIRETEA_CACHE_KEY, REPO_TTL_MS, true)
        if (stale) repos = stale
        else throw err
      }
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

function HighlightText({ text, query }: { text: string; query: string }) {
  const q = query.trim()
  if (!q) return <>{text}</>
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'))
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? (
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

interface SearchModalProps {
  open: boolean
  onClose: () => void
}

export function SearchModal({ open, onClose }: SearchModalProps) {
  const [query, setQuery] = useState('')
  const [items, setItems] = useState<SearchItem[]>(cachedItems ?? [])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [activeIdx, setActiveIdx] = useState(0)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const { blogResults, githubResults, repoResults, flatResults } = useMemo(() => {
    const q = query.trim().toLowerCase()
    const match = (item: SearchItem) =>
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.excerpt.toLowerCase().includes(q) ||
      (item.meta?.toLowerCase().includes(q) ?? false)

    const blogs = items.filter((i) => i.source === 'blog' && match(i))
    const ghs = items.filter((i) => i.source === 'github' && match(i))
    const repos = items.filter((i) => i.source === 'repo' && match(i))

    const slicedBlogs = q ? blogs : blogs.slice(0, 5)
    const slicedGhs = q ? ghs : ghs.slice(0, 5)
    const slicedRepos = q ? repos : repos.slice(0, 4)

    return {
      blogResults: slicedBlogs,
      githubResults: slicedGhs,
      repoResults: slicedRepos,
      flatResults: [...slicedBlogs, ...slicedGhs, ...slicedRepos],
    }
  }, [items, query])

  useEffect(() => {
    setActiveIdx(0)
  }, [query, open])

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20)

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
        window.open(flatResults[activeIdx].url, '_blank', 'noopener,noreferrer')
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose, flatResults, activeIdx])

  if (!open) return null

  return (
    <div
      className="search-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="聚合搜索"
    >
      <div className="search-modal" onClick={(e) => e.stopPropagation()}>
        <div className="search-modal-header">
          <span className="search-modal-icon" aria-hidden="true">
            <SearchIcon size={18} />
          </span>
          <input
            ref={inputRef}
            type="text"
            className="search-modal-input"
            placeholder="搜索博客文章、GitHub 项目、FireTea 仓库..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="search-modal-esc" onClick={onClose}>
            Esc
          </button>
        </div>

        <div className="search-modal-body">
          {loading && <div className="search-modal-empty">正在加载数据...</div>}

          {!loading && error && (
            <div className="search-modal-empty">暂时无法获取搜索数据，请稍后再试。</div>
          )}

          {!loading && !error && flatResults.length === 0 && (
            <div className="search-modal-empty">没有找到与 “{query}” 相关的内容</div>
          )}

          {!loading && !error && blogResults.length > 0 && (
            <div className="search-group">
              <div className="search-group-title">博客</div>
              {blogResults.map((item, idx) => (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className={`search-row${activeIdx === idx ? ' active' : ''}`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={onClose}
                >
                  <span className="search-row-icon">
                    <BlogIcon size={16} />
                  </span>
                  <div className="search-row-content">
                    <div className="search-row-title">
                      <HighlightText text={item.title} query={query} />
                    </div>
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
            <kbd>↓</kbd> 导航
          </span>
          <span className="search-footer-hint">
            <kbd>↵</kbd> 选择
          </span>
        </div>
      </div>
    </div>
  )
}
