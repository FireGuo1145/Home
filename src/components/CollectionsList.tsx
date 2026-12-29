import { Link } from 'react-router'
import { allCollections } from '../data/collections.ts'
import { ArrowUpRightIcon } from './Icons.tsx'
import { useI18n } from '../i18n/index.tsx'

export function CollectionsList() {
  const { t } = useI18n()

  if (allCollections.length === 0) {
    return (
      <section className="card reveal stagger-1">
        <p className="card-text">{t('collectionsEmpty')}</p>
      </section>
    )
  }

  return (
    <section className="collection-grid">
      {allCollections.map((col, idx) => (
        <Link
          key={col.slug}
          to={`/collections/${col.slug}`}
          className={`card card-interactive collection-overview-card reveal stagger-${Math.min((idx % 4) + 1, 4)}`}
        >
          <div className="collection-overview-top">
            <span className={`collection-status-badge ${col.status}`}>
              {col.status === 'completed' ? t('collectionCompleted') : t('collectionUpdating')}
            </span>
            <span className="arrow-nudge">
              <ArrowUpRightIcon size={16} />
            </span>
          </div>

          <div className="collection-overview-head">
            <h2 className="card-title" style={{ marginBottom: 6 }}>
              {col.title}
            </h2>
            <p className="card-text collection-overview-desc">{col.description}</p>
          </div>

          <ul className="collection-preview-list">
            {col.items.slice(0, 3).map((item) => (
              <li key={item.post.slug} className="collection-preview-item">
                <span className="collection-chapter-num">{item.number}</span>
                <span className="collection-preview-title">{item.post.title}</span>
              </li>
            ))}
          </ul>

          <div className="collection-overview-footer">
            <span>{t('collectionTotalPosts', { n: col.total })}</span>
            {col.updatedAt && <span>{col.updatedAt}</span>}
          </div>
        </Link>
      ))}
    </section>
  )
}
