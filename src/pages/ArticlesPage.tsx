import { Link } from 'react-router'
import { PaginatedPosts } from '../components/PaginatedPosts.tsx'
import { MemoFeed } from '../components/MemoFeed.tsx'
import { useI18n } from '../i18n/index.tsx'

export type ArticlesTab = 'articles' | 'memo'

interface ArticlesPageProps {
  activeTab?: ArticlesTab
}

export function ArticlesPage({ activeTab = 'articles' }: ArticlesPageProps) {
  const { t } = useI18n()

  return (
    <>
      <div
        className="reveal stagger-1"
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <p className="eyebrow">WRITING &amp; MOMENTS</p>
          <h1 className="section-title">{t('articlesPageTitle')}</h1>
          <p className="section-desc">
            {activeTab === 'memo' ? t('memoDesc') : t('articlesPageDesc')}
          </p>
        </div>

        <div className="segment-tabs" role="tablist" aria-label={t('articlesPageTitle')}>
          {(
            [
              { key: 'articles', label: t('tabArticlesShort'), to: '/archives' },
              { key: 'memo', label: t('tabMemo'), to: '/memo' },
            ] as const
          ).map((item) => (
            <Link
              key={item.key}
              to={item.to}
              role="tab"
              aria-selected={activeTab === item.key}
              className={`segment-tab${activeTab === item.key ? ' active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>

      {activeTab === 'articles' && <PaginatedPosts />}
      {activeTab === 'memo' && <MemoFeed />}
    </>
  )
}
