import { useEffect, useState } from 'react'
import { ArrowUpRightIcon } from './Icons.tsx'
import { readCache, writeCache } from '../utils/cache.ts'

const BLOG_CACHE_KEY = 'blog_posts_v1'
const BLOG_TTL_MS = 15 * 60 * 1000

interface HaloPost {
  metadata: { name: string }
  spec: {
    title: string
    publishTime?: string
    pinned?: boolean
  }
  status?: {
    permalink?: string
    excerpt?: string
  }
  stats?: {
    visit?: number
    upvote?: number
    comment?: number
  }
  categories?: Array<{
    spec?: { displayName?: string }
  }>
}

interface HaloPostsResponse {
  items: HaloPost[]
}

interface RankedPost {
  id: string
  title: string
  url: string
  excerpt: string
  dateText: string
  visits: number
  category?: string
  score: number
}

function rankPosts(items: HaloPost[], limit = 10): RankedPost[] {
  const now = Date.now()
  const maxVisits = Math.max(1, ...items.map((p) => p.stats?.visit ?? 0))

  return items
    .filter((p) => p.spec?.title && p.status?.permalink)
    .map((p) => {
      const visits = p.stats?.visit ?? 0
      const publishMs = p.spec.publishTime ? Date.parse(p.spec.publishTime) : now
      const ageDays = Math.max(0, (now - publishMs) / (1000 * 60 * 60 * 24))

      // 结合阅读量（对数平滑 + 归一化）与发布时间衰减的综合热度算法
      const popularity = Math.log1p(visits) * 0.65 + (visits / maxVisits) * 3.5
      const timeDecay = Math.pow(1 + ageDays / 30, 0.6)
      const score = popularity / timeDecay

      const dateObj = new Date(publishMs)
      const dateText = Number.isNaN(dateObj.getTime())
        ? ''
        : `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(
            dateObj.getDate(),
          ).padStart(2, '0')}`

      const permalink = p.status?.permalink ?? ''
      const url = permalink.startsWith('http')
        ? permalink
        : `https://blog.fireguo.com${permalink}`

      return {
        id: p.metadata.name,
        title: p.spec.title,
        url,
        excerpt: p.status?.excerpt ?? '',
        dateText,
        visits,
        category: p.categories?.[0]?.spec?.displayName,
        score,
      }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

async function fetchPosts(): Promise<HaloPost[]> {
  const fresh = readCache<HaloPost[]>(BLOG_CACHE_KEY, BLOG_TTL_MS)
  if (fresh) return fresh

  try {
    const res = await fetch(
      'https://blog.fireguo.com/apis/api.content.halo.run/v1alpha1/posts?size=100',
    )
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as HaloPostsResponse
    const items = data.items ?? []
    if (items.length > 0) writeCache(BLOG_CACHE_KEY, items)
    return items
  } catch (err) {
    const stale = readCache<HaloPost[]>(BLOG_CACHE_KEY, BLOG_TTL_MS, true)
    if (stale) return stale
    throw err
  }
}

export function FeaturedPosts() {
  const [posts, setPosts] = useState<RankedPost[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    fetchPosts()
      .then((items) => {
        if (!active) return
        setPosts(rankPosts(items, 10))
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

  return (
    <section className="card reveal stagger-4">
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
            FEATURED POSTS
          </p>
          <h2 className="card-title" style={{ marginBottom: 0 }}>
            精选文章
          </h2>
        </div>
        <a
          href="https://blog.fireguo.com"
          target="_blank"
          rel="noreferrer"
          className="btn btn-secondary"
          style={{ padding: '6px 14px', fontSize: 13 }}
        >
          <span>全部文章</span>
          <ArrowUpRightIcon size={14} />
        </a>
      </div>

      {loading && <div className="heatmap-skeleton">正在从博客加载精选文章...</div>}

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
        posts.length === 0 ? (
          <div className="heatmap-skeleton">
            当前无法加载文章，可前往{' '}
            <a href="https://blog.fireguo.com" target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>
              blog.fireguo.com
            </a>{' '}
            阅读。
          </div>
        ) : (
          <div className="featured-post-list">
            {posts.map((post, idx) => (
              <a
                key={post.id}
                href={post.url}
                target="_blank"
                rel="noreferrer"
                className="featured-post-item"
              >
                <span className="featured-post-rank">{String(idx + 1).padStart(2, '0')}</span>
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
        )
      )}
    </section>
  )
}
