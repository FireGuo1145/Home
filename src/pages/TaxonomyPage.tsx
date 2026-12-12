import { Link, useParams } from 'react-router'
import { ArrowUpRightIcon } from '../components/Icons.tsx'
import {
  allCategories,
  allPosts,
  allTags,
  getPostsByCategory,
  getPostsByTag,
} from '../data/posts.ts'

interface TaxonomyPageProps {
  mode: 'tags' | 'categories'
}

export function TaxonomyPage({ mode }: TaxonomyPageProps) {
  const { name } = useParams()
  const activeName = name ? decodeURIComponent(name) : ''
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
            {activeName ? `${isTag ? '# ' : ''}${activeName}` : isTag ? '标签' : '分类'}
          </h1>
          <p className="section-desc">
            {activeName
              ? `共 ${posts.length} 篇文章`
              : `共 ${items.length} 个${isTag ? '标签' : '分类'}，点击筛选对应文章。`}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/archives" className="btn btn-secondary" style={{ padding: '7px 14px', fontSize: 13 }}>
            全部归档
          </Link>
          <Link
            to={isTag ? '/categories' : '/tags'}
            className="btn btn-secondary"
            style={{ padding: '7px 14px', fontSize: 13 }}
          >
            {isTag ? '查看分类' : '查看标签'}
          </Link>
        </div>
      </div>

      <section className="card reveal stagger-1">
        <div className="taxonomy-cloud">
          <Link
            to={isTag ? '/tags' : '/categories'}
            className={`taxonomy-pill${!activeName ? ' active' : ''}`}
          >
            <span>全部</span>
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
          <div className="featured-post-list">
            {posts.map((post, idx) => (
              <Link key={post.slug} to={post.permalink} className="featured-post-item">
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
