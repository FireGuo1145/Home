import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router'
import { ArrowUpRightIcon } from './Icons.tsx'
import { allPosts } from '../data/posts.ts'
import { useI18n } from '../i18n/index.tsx'
import { captureTitleTransition, playReturnTransition } from '../utils/titleTransition.ts'

export function FeaturedPosts() {
  const { t } = useI18n()
  const posts = allPosts.slice(0, 10)
  const listRef = useRef<HTMLDivElement | null>(null)

  useLayoutEffect(() => {
    return playReturnTransition(listRef.current, '.featured-post-title', '.post-list-thumb')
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
            {t('featuredTitle')}
          </h2>
        </div>
        <Link
          to="/archives"
          className="btn btn-secondary"
          style={{ padding: '6px 14px', fontSize: 13 }}
        >
          <span>{t('allArticlesBtn')}</span>
          <ArrowUpRightIcon size={14} />
        </Link>
      </div>

      {posts.length === 0 ? (
        <div className="heatmap-skeleton">暂无文章，在 posts/ 目录添加 .md 文件即可显示。</div>
      ) : (
        <div ref={listRef} className="featured-post-list">
          {posts.map((post, idx) => (
            <Link
              key={post.slug}
              to={post.permalink}
              data-post-slug={post.slug}
              className="featured-post-item"
              onClick={(e) =>
                captureTitleTransition(
                  post.slug,
                  e.currentTarget.querySelector<HTMLElement>('.featured-post-title'),
                  e.currentTarget.querySelector<HTMLImageElement>('.post-list-thumb'),
                )
              }
            >
              {post.cover ? (
                <img
                  src={post.cover}
                  alt={post.title}
                  loading="lazy"
                  className="post-list-thumb"
                />
              ) : (
                <span className="featured-post-rank">{String(idx + 1).padStart(2, '0')}</span>
              )}
              <div className="featured-post-body">
                <div className="featured-post-title-row">
                  <span className="featured-post-title">{post.title}</span>
                  <span className="arrow-nudge">
                    <ArrowUpRightIcon size={15} />
                  </span>
                </div>
                {post.excerpt && <p className="featured-post-excerpt">{post.excerpt}</p>}
                <div className="featured-post-meta">
                  {post.categories.map((c) => (
                    <span key={c} className="tag">
                      {c}
                    </span>
                  ))}
                  {post.tags.map((t) => (
                    <span key={t} className="tag">
                      # {t}
                    </span>
                  ))}
                  {post.date && <span>{post.date}</span>}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}
