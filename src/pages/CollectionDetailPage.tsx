import { useLayoutEffect, useRef } from 'react'
import { Link, useParams } from 'react-router'
import { getCollectionBySlug } from '../data/collections.ts'
import { ArrowUpRightIcon } from '../components/Icons.tsx'
import { useI18n } from '../i18n/index.tsx'
import { captureTitleTransition, playReturnTransition } from '../utils/titleTransition.ts'

export function CollectionDetailPage() {
  const { slug = '' } = useParams()
  const { t } = useI18n()
  const collection = getCollectionBySlug(slug)
  const listWrapRef = useRef<HTMLDivElement | null>(null)

  useLayoutEffect(() => {
    return playReturnTransition(listWrapRef.current, '.collection-detail-title')
  }, [slug])

  if (!collection) {
    return (
      <section className="card reveal stagger-1">
        <p className="eyebrow">404</p>
        <h1 className="section-title">{t('collectionNotFound')}</h1>
        <p className="card-text" style={{ marginBottom: 20 }}>
          <code>{slug}</code>
        </p>
        <Link to="/collections" className="btn btn-primary">
          {t('backCollections')}
        </Link>
      </section>
    )
  }

  const firstItem = collection.items[0]

  return (
    <>
      <section className="card collection-hero-card reveal stagger-1">
        <div className="collection-hero-top">
          <Link to="/collections" className="collection-back-link">
            ← {t('backCollections')}
          </Link>
          <span className={`collection-status-badge ${collection.status}`}>
            {collection.status === 'completed' ? t('collectionCompleted') : t('collectionUpdating')}
          </span>
        </div>

        <div className="collection-hero-main">
          <div>
            <p className="eyebrow" style={{ marginBottom: 6 }}>
              COLLECTION · {t('collectionTotalPosts', { n: collection.total })}
            </p>
            <h1 className="section-title" style={{ marginBottom: 10 }}>
              {collection.title}
            </h1>
            <p className="card-text">{collection.description}</p>
          </div>
        </div>

        <div className="collection-hero-footer">
          <div className="collection-hero-stats">
            {collection.sections.length > 1 && (
              <span className="tag">
                {t('collectionSectionsCount', { n: collection.sections.length })}
              </span>
            )}
            <span className="tag">{t('collectionTotalPosts', { n: collection.total })}</span>
            {collection.updatedAt && (
              <span className="tag">
                {t('collectionUpdated', { date: collection.updatedAt })}
              </span>
            )}
          </div>

          {firstItem && (
            <Link to={firstItem.post.permalink} className="btn btn-primary">
              <span>{t('collectionStartReading')}</span>
              <ArrowUpRightIcon size={15} />
            </Link>
          )}
        </div>
      </section>

      <div ref={listWrapRef} className="collection-detail-sections">
        {collection.sections.map((section, sIdx) => (
          <section
            key={section.index}
            className={`card collection-detail-section reveal stagger-${Math.min(sIdx + 2, 4)}`}
          >
            <div className="collection-detail-section-head">
              <h2 className="card-title" style={{ marginBottom: 0 }}>
                {section.title}
              </h2>
              <span className="collection-section-meta">
                {t('collectionSectionCount', { n: section.items.length })}
              </span>
            </div>

            <div className="collection-detail-list">
              {section.items.map((item) => (
                <Link
                  key={item.post.slug}
                  to={item.post.permalink}
                  data-post-slug={item.post.slug}
                  className="collection-detail-item"
                  onClick={(e) =>
                    captureTitleTransition(
                      item.post.slug,
                      e.currentTarget.querySelector<HTMLElement>('.collection-detail-title'),
                    )
                  }
                >
                  <span className="collection-detail-num">{item.number}</span>
                  <div className="collection-detail-body">
                    <div className="collection-detail-title-row">
                      <span className="collection-detail-title">{item.post.title}</span>
                      <span className="arrow-nudge">
                        <ArrowUpRightIcon size={15} />
                      </span>
                    </div>
                    {item.post.excerpt && (
                      <p className="collection-detail-excerpt">{item.post.excerpt}</p>
                    )}
                    {item.post.date && (
                      <span className="collection-detail-date">{item.post.date}</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}
