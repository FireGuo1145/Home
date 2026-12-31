import { Link, useLocation, useNavigate } from 'react-router'
import { ArrowUpRightIcon, BlogIcon, GlobeIcon, HomeIcon } from '../components/Icons.tsx'
import { allPosts } from '../data/posts.ts'
import { useI18n } from '../i18n/index.tsx'
import { captureTitleTransition } from '../utils/titleTransition.ts'

export function NotFoundPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { t } = useI18n()
  const recentPosts = allPosts.slice(0, 3)

  const handleGoBack = () => {
    if (window.history.length > 1 && window.history.state?.idx > 0) {
      void navigate(-1)
    } else {
      void navigate('/')
    }
  }

  return (
    <>
      <section className="card notfound-card reveal stagger-1">
        <div className="notfound-glow" aria-hidden="true" />

        <div className="notfound-code-wrap" aria-hidden="true">
          <span className="notfound-digit">4</span>
          <span className="notfound-orbit">
            <span className="notfound-orbit-ring" />
            <span className="notfound-orbit-dot" />
            <svg
              className="notfound-cat-icon"
              width="38"
              height="38"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 10.5V5.8c0-.8.9-1.2 1.5-.7l2.9 2.3a7.2 7.2 0 0 1 5.2 0l2.9-2.3c.6-.5 1.5-.1 1.5.7v4.7c.9 1.1 1.5 2.4 1.5 3.9 0 3.5-3.8 6.1-8.5 6.1S3.5 17.9 3.5 14.4c0-1.5.6-2.8 1.5-3.9Z" />
              <circle cx="9.2" cy="13.8" r="0.9" fill="currentColor" stroke="none" />
              <circle cx="14.8" cy="13.8" r="0.9" fill="currentColor" stroke="none" />
              <path d="M10.8 16.4c.7.5 1.7.5 2.4 0" />
            </svg>
          </span>
          <span className="notfound-digit">4</span>
        </div>

        <div className="notfound-path-pill">
          <span className="notfound-status-dot" aria-hidden="true" />
          <span className="notfound-status-code">404</span>
          <code className="notfound-path-text">{location.pathname}</code>
        </div>

        <h1 className="notfound-title">{t('notFoundTitle')}</h1>
        <p className="notfound-desc">{t('notFoundDesc')}</p>

        <div className="notfound-actions">
          <Link to="/" className="btn btn-primary">
            <HomeIcon size={16} />
            <span>{t('notFoundHomeBtn')}</span>
          </Link>
          <button type="button" className="btn btn-secondary" onClick={handleGoBack}>
            <span aria-hidden="true">←</span>
            <span>{t('backBtn')}</span>
          </button>
          <Link to="/archives" className="btn btn-secondary">
            <BlogIcon size={16} />
            <span>{t('navArticles')}</span>
          </Link>
          <Link to="/projects" className="btn btn-secondary">
            <GlobeIcon size={16} />
            <span>{t('navProjects')}</span>
          </Link>
        </div>
      </section>

      {recentPosts.length > 0 && (
        <section className="card reveal stagger-2">
          <div className="notfound-suggest-head">
            <div>
              <p className="eyebrow" style={{ marginBottom: 4 }}>
                MAYBE YOU&apos;RE LOOKING FOR
              </p>
              <h2 className="card-title" style={{ marginBottom: 0 }}>
                {t('notFoundSuggestTitle')}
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

          <div className="featured-post-list">
            {recentPosts.map((post, idx) => (
              <Link
                key={post.slug}
                to={post.permalink}
                data-post-slug={post.slug}
                className="featured-post-item"
                onClick={(e) =>
                  captureTitleTransition(
                    post.slug,
                    e.currentTarget.querySelector<HTMLElement>('.featured-post-title'),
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
                  {post.date && (
                    <div className="featured-post-meta">
                      <span>{post.date}</span>
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  )
}
