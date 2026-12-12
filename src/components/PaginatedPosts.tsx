import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRightIcon } from './Icons.tsx'
import { readCache, writeCache } from '../utils/cache.ts'

const BLOG_CACHE_KEY = 'blog_posts_v1'
const BLOG_TTL_MS = 15 * 60 * 1000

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

interface PostItem {
  id: string
  title: string
  url: string
  excerpt: string
  dateText: string
  visits: number
  category?: string
}

const PAGE_SIZE = 8

async function fetchAllPosts(): Promise<PostItem[]> {
  let items = readCache<HaloPost[]>(BLOG_CACHE_KEY, BLOG_TTL_MS) ?? []
  if (items.length === 0) {
    try {
      const res = await fetch(
        'https://blog.fireguo.com/apis/api.content.halo.run/v1alpha1/posts?size=100',
      )
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = (await res.json()) as { items?: HaloPost[] }
      items = data.items ?? []
    } catch (err) {
      const stale = readCache<HaloPost[]>(BLOG_CACHE_KEY, BLOG_TTL_MS, true)
      if (stale) items = stale
      else throw err
    }
    if (items.length > 0) writeCache(BLOG_CACHE_KEY, items)
  }

  return items
    .filter((p) => p.spec?.title && p.status?.permalink)
    .map((p) => {
      const d = p.spec.publishTime ? new Date(p.spec.publishTime) : null
      const dateText =
        d && !Number.isNaN(d.getTime())
          ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
              d.getDate(),
            ).padStart(2, '0')}`
          : ''
      const permalink = p.status?.permalink ?? ''
      return {
        id: p.metadata.name,
        title: p.spec.title,
        url: permalink.startsWith('http') ? permalink : `https://blog.fireguo.com${permalink}`,
        excerpt: p.status?.excerpt ?? '',
        dateText,
        visits: p.stats?.visit ?? 0,
        category: p.categories?.[0]?.spec?.displayName,
      }
    })
}

export function PaginatedPosts() {
  const [posts, setPosts] = useState<PostItem[]>([])
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    fetchAllPosts()
      .then((list) => {
        if (!active) return
        setPosts(list)
        setLoading(false)
      })
      .catch(() => {
        if (!active) return
        setError(true)
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const totalPages = Math.max(1, Math.ceil(posts.length / PAGE_SIZE))
  const currentPosts = useMemo(
    () => posts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [posts, page],
  )

  return (
    <section className="card reveal stagger-1">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div>
          <p className="eyebrow" style={{ marginBottom: 4 }}>
            ARTICLES
          </p>
          <h2 className="card-title" style={{ marginBottom: 0 }}>
            文章列表{posts.length > 0 ? ` (${posts.length})` : ''}
          </h2>
        </div>
        <a
          href="https://blog.fireguo.com"
          target="_blank"
          rel="noreferrer"
          className="btn btn-secondary"
          style={{ padding: '6px 14px', fontSize: 13 }}
        >
          <span>访问博客</span>
          <ArrowUpRightIcon size={14} />
        </a>
      </div>

      {loading && <div className="heatmap-skeleton">正在加载文章列表...</div>}

      {error && (
        <div className="heatmap-skeleton">
          暂时无法加载文章，可前往{' '}
          <a
            href="https://blog.fireguo.com"
            target="_blank"
            rel="noreferrer"
            style={{ textDecoration: 'underline' }}
          >
            blog.fireguo.com
          </a>{' '}
          阅读。
        </div>
      )}

      {!loading && !error && (
        <>
          {posts.length === 0 && (
            <div className="heatmap-skeleton">
              当前无法加载文章，可前往{' '}
              <a href="https://blog.fireguo.com" target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>
                blog.fireguo.com
              </a>{' '}
              阅读。
            </div>
          )}
          <div className="featured-post-list">
            {currentPosts.map((post, idx) => (
              <a
                key={post.id}
                href={post.url}
                target="_blank"
                rel="noreferrer"
                className="featured-post-item"
              >
                <span className="featured-post-rank">
                  {String((page - 1) * PAGE_SIZE + idx + 1).padStart(2, '0')}
                </span>
                <div className="featured-post-body">
                  <div className="featured-post-title-row">
                    <span className="featured-post-title">{post.title}</span>
                    <span className="arrow-nudge">
                      <ArrowUpRightIcon size={15} />
                    </span>
                  </div>
                  {post.excerpt && <p className="featured-post-excerpt">{post.excerpt}</p>}
                  <div className="featured-post-meta">
                    {post.category && <span className="tag">{post.category}</span>}
                    {post.dateText && <span>{post.dateText}</span>}
                    <span>{post.visits} 阅读</span>
                  </div>
                </div>
              </a>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="pagination-bar" aria-label="文章分页">
              <button
                type="button"
                className="pagination-btn"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                上一页
              </button>
              <div className="pagination-pages">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                  <button
                    key={num}
                    type="button"
                    className={`pagination-num${page === num ? ' active' : ''}`}
                    onClick={() => setPage(num)}
                  >
                    {num}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="pagination-btn"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                下一页
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}
