import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ArrowUpRightIcon } from './Icons.tsx'
import { allCategories, allPosts, allTags } from '../data/posts.ts'
import { useI18n } from '../i18n/index.tsx'

const PAGE_SIZE = 8

export function PaginatedPosts() {
  const { t } = useI18n()
  const [page, setPage] = useState(1)
  const totalPages = Math.max(1, Math.ceil(allPosts.length / PAGE_SIZE))
  const currentPosts = useMemo(
    () => allPosts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [page],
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
          flexWrap: 'wrap',
        }}
      >
        <div>
          <p className="eyebrow" style={{ marginBottom: 4 }}>
            ARTICLES
          </p>
          <h2 className="card-title" style={{ marginBottom: 0 }}>
            {t('articlesListTitle')} ({allPosts.length})
          </h2>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link
            to="/categories"
            className="btn btn-secondary"
            style={{ padding: '6px 14px', fontSize: 13 }}
          >
            {t('categoriesBtn')} ({allCategories.length})
          </Link>
          <Link
            to="/tags"
            className="btn btn-secondary"
            style={{ padding: '6px 14px', fontSize: 13 }}
          >
            <span>
              {t('allTagsBtn')} ({allTags.length})
            </span>
            <ArrowUpRightIcon size={14} />
          </Link>
        </div>
      </div>

      {allPosts.length === 0 ? (
        <div className="heatmap-skeleton">暂无文章，在 posts/ 目录添加 .md 文件即可显示。</div>
      ) : (
        <>
          <div className="featured-post-list">
            {currentPosts.map((post, idx) => (
              <Link key={post.slug} to={post.permalink} className="featured-post-item">
                {post.cover ? (
                  <img
                    src={post.cover}
                    alt={post.title}
                    loading="lazy"
                    className="post-list-thumb"
                  />
                ) : (
                  <span className="featured-post-rank">
                    {String((page - 1) * PAGE_SIZE + idx + 1).padStart(2, '0')}
                  </span>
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
                    {post.pinned && <span className="tag">置顶</span>}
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

          {totalPages > 1 && (
            <div className="pagination-bar" aria-label="文章分页">
              <button
                type="button"
                className="pagination-btn"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                {t('prevPage')}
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
                {t('nextPage')}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}
