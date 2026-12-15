import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { ArrowUpRightIcon, BlogIcon, GitBranchIcon, GithubIcon, SearchIcon } from './Icons.tsx'
import { fetchFeaturedRepos, fetchUserOtherRepos } from '../data/repos.ts'
import { allPosts } from '../data/posts.ts'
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
  source: 'blog' | 'github' | 'repo'
  title: string
  url: string
  excerpt: string
  meta?: string
}

let cachedItems: SearchItem[] | null = null

async function fetchBlogItems(): Promise<SearchItem[]> {
  return allPosts.map((p) => {
    const parts = [...p.categories, ...p.tags.map((t) => `#${t}`), p.date].filter(Boolean)
    return {
      id: `blog-${p.slug}`,
      source: 'blog' as const,
      title: p.title,
      url: p.permalink,
      excerpt: p.excerpt,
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
  const navigate = useNavigate()
  const { t } = useI18n()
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
