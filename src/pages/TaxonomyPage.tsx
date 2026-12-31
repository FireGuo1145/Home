import { useLayoutEffect, useRef } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowUpRightIcon } from '../components/Icons.tsx'
import {
  allCategories,
  allPosts,
  allTags,
  getPostsByCategory,
  getPostsByTag,
} from '../data/posts.ts'
import { useI18n } from '../i18n/index.tsx'
import { captureTitleTransition, playReturnTransition } from '../utils/titleTransition.ts'

interface TaxonomyPageProps {
  mode: 'tags' | 'categories'
}

export function TaxonomyPage({ mode }: TaxonomyPageProps) {
  const { name } = useParams()
  const { t } = useI18n()
  const listRef = useRef<HTMLDivElement | null>(null)
  const activeName = name ? decodeURIComponent(name) : ''

  useLayoutEffect(() => {
    return playReturnTransition(listRef.current, '.featured-post-title', '.post-list-thumb')
  }, [activeName, mode])
  const isTag = mode === 'tags'
  const items = isTag ? allTags : allCategories
  const posts = activeName
    ? isTag
      ? getPostsByTag(activeName)
      : getPostsByCategory(activeName)
    : allPosts

  return (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <p className="eyebrow">{isTag ? 'TAGS' : 'CATEGORIES'}</p>
          <h1 className="section-title">
            {activeName
              ? `${isTag ? '# ' : ''}${activeName}`
              : isTag
                ? t('tagsBtn')
                : t('categoriesBtn')}
          </h1>
          <p className="section-desc">
            {activeName
              ? t('totalPostsCount', { n: posts.length })
              : isTag
                ? t('totalTagsCount', { n: items.length })
                : t('totalCatsCount', { n: items.length })}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/archives" className="btn btn-secondary" style={{ padding: '7px 14px', fontSize: 13 }}>
            {t('allArchiveBtn')}
          </Link>
          <Link
            to={isTag ? '/categories' : '/tags'}
            className="btn btn-secondary"
            style={{ padding: '7px 14px', fontSize: 13 }}
          >
            {isTag ? t('viewCategories') : t('viewTags')}
          </Link>
        </div>
      </div>

      <section className="card reveal stagger-1">
        <div className="taxonomy-cloud">
          <Link
            to={isTag ? '/tags' : '/categories'}
            className={`taxonomy-pill${!activeName ? ' active' : ''}`}
          >
            <span>{t('all')}</span>
            <span className="taxonomy-count">{allPosts.length}</span>
          </Link>
          {items.map((item) => (
            <Link
              key={item.name}
              to={`/${mode}/${encodeURIComponent(item.name)}`}
              className={`taxonomy-pill${activeName === item.name ? ' active' : ''}`}
            >
              <span>{isTag ? `# ${item.name}` : item.name}</span>
              <span className="taxonomy-count">{item.count}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="card reveal stagger-2">
        {posts.length === 0 ? (
          <div className="heatmap-skeleton">该{isTag ? '标签' : '分类'}下暂无文章。</div>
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
    </>
  )
}
