import { useLayoutEffect, useMemo, useRef } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { ArrowUpRightIcon } from './Icons.tsx'
import { allCategories, allPosts, allTags } from '../data/posts.ts'
import { useI18n } from '../i18n/index.tsx'
import { captureTitleTransition, playReturnTransition } from '../utils/titleTransition.ts'

const PAGE_SIZE = 8

export function PaginatedPosts() {
  const { t } = useI18n()
  const { page: paramPage } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const listRef = useRef<HTMLDivElement | null>(null)
  const sectionRef = useRef<HTMLElement | null>(null)

  const totalPages = Math.max(1, Math.ceil(allPosts.length / PAGE_SIZE))
  const rawPage = Number(searchParams.get('page') || paramPage || 1)
  const page = Number.isFinite(rawPage) ? Math.max(1, Math.min(totalPages, Math.floor(rawPage))) : 1

  const prevPageRef = useRef(page)
  const slideDir =
    page > prevPageRef.current ? 'next' : page < prevPageRef.current ? 'prev' : 'none'

  useLayoutEffect(() => {
    prevPageRef.current = page
  }, [page])

  useLayoutEffect(() => {
    return playReturnTransition(listRef.current, '.featured-post-title', '.post-list-thumb')
  }, [page])

  const currentPosts = useMemo(
    () => allPosts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [page],
  )

  const goToPage = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage))
    if (clamped === page) return
    const next = new URLSearchParams(searchParams)
    if (clamped <= 1) {
      next.delete('page')
    } else {
      next.set('page', String(clamped))
    }
    setSearchParams(next)
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <section ref={sectionRef} className="card reveal stagger-1">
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
          <div
            ref={listRef}
            key={page}
            className={`featured-post-list${slideDir !== 'none' ? ` page-slide-${slideDir}` : ''}`}
          >
            {currentPosts.map((post, idx) => (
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
                    {post.tags.map((tag) => (
                      <span key={tag} className="tag">
                        # {tag}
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
                onClick={() => goToPage(page - 1)}
              >
                {t('prevPage')}
              </button>
              <div className="pagination-pages">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                  <button
                    key={num}
                    type="button"
                    className={`pagination-num${page === num ? ' active' : ''}`}
                    aria-current={page === num ? 'page' : undefined}
                    onClick={() => goToPage(num)}
                  >
                    {num}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="pagination-btn"
                disabled={page >= totalPages}
                onClick={() => goToPage(page + 1)}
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
