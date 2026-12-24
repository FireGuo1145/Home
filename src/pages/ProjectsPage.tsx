import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  ActivityIcon,
  ArrowUpRightIcon,
  BlogIcon,
  CodeIcon,
  DriveIcon,
  GitBranchIcon,
  GithubIcon,
  MemoIcon,
} from '../components/Icons.tsx'
import { FeaturedPosts } from '../components/FeaturedPosts.tsx'
import { PaginatedPosts } from '../components/PaginatedPosts.tsx'
import { GitHubHeatmap } from '../components/GitHubHeatmap.tsx'
import {
  INITIAL_FEATURED_REPOS,
  fetchFeaturedRepos,
  fetchUserOtherRepos,
  type GitHubRepoItem,
} from '../data/repos.ts'
import { useI18n } from '../i18n/index.tsx'

export type ProjectTab = 'repos' | 'sites' | 'articles'

interface ProjectsPageProps {
  activeTab?: ProjectTab
}

interface SiteItem {
  title: string
  url: string
  description: string
  icon: ReactNode
  accentBg: string
  accentColor: string
}

const sites: SiteItem[] = [
  {
    title: '博客',
    url: 'https://blog.fireguo.com',
    description: '记录技术笔记、折腾经历与日常思考。',
    icon: <BlogIcon size={24} />,
    accentBg: 'rgba(99, 102, 241, 0.12)',
    accentColor: '#6366f1',
  },
  {
    title: '网盘',
    url: 'https://pan.fireguo.com',
    description: '存放我的资源。',
    icon: <DriveIcon size={24} />,
    accentBg: 'rgba(139, 92, 246, 0.12)',
    accentColor: '#8b5cf6',
  },
  {
    title: '服务状态检测',
    url: 'https://uptime.fireguo.com',
    description: '实时监控各个个人站点与在线服务的运行状态。',
    icon: <ActivityIcon size={24} />,
    accentBg: 'rgba(16, 185, 129, 0.12)',
    accentColor: '#10b981',
  },
  {
    title: 'FireTea',
    url: 'https://repo.fireguo.com',
    description: '自建 Git 代码托管与项目仓库。',
    icon: <GitBranchIcon size={24} />,
    accentBg: 'rgba(249, 115, 22, 0.12)',
    accentColor: '#f97316',
  },
  {
    title: '算法演示 · Algo Lab',
    url: 'https://algolab.fireguo.com',
    description: '交互式算法可视化与演示实验室。',
    icon: <CodeIcon size={24} />,
    accentBg: 'rgba(14, 165, 233, 0.12)',
    accentColor: '#0ea5e9',
  },
  {
    title: 'FireGuoの空间',
    url: 'https://memo.fireguo.com',
    description: 'FireGuo的碎碎念区',
    icon: <MemoIcon size={24} />,
    accentBg: 'rgba(236, 72, 153, 0.12)',
    accentColor: '#ec4899',
  },
]

export function ProjectsPage({ activeTab = 'repos' }: ProjectsPageProps) {
  const { t } = useI18n()
  const tab = activeTab
  const [featuredRepos, setFeaturedRepos] = useState<GitHubRepoItem[]>(INITIAL_FEATURED_REPOS)
  const [otherRepos, setOtherRepos] = useState<GitHubRepoItem[]>([])
  const [loadingOther, setLoadingOther] = useState(true)
  const [otherError, setOtherError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void fetchFeaturedRepos().then((list) => {
      if (!cancelled) setFeaturedRepos(list)
    })
    void fetchUserOtherRepos()
      .then((list) => {
        if (!cancelled) {
          setOtherRepos(list)
          setOtherError(null)
          setLoadingOther(false)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setOtherError(
            err instanceof Error && err.message === 'RATE_LIMIT'
              ? 'GitHub API 触发匿名限流（60次/小时），请稍后再试或点击右上角查看全部仓库。'
              : '暂时无法拉取其他仓库列表，请点击右上角前往 GitHub 查看。',
          )
          setLoadingOther(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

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
          <p className="eyebrow">PROJECTS &amp; SITES</p>
          <h1 className="section-title">{t('projectsTitle')}</h1>
          <p className="section-desc">{t('projectsDesc')}</p>
        </div>

        <div className="segment-tabs" role="tablist" aria-label={t('projectsTitle')}>
          {(
            [
              { key: 'repos', label: t('tabRepos'), to: '/projects' },
              { key: 'sites', label: t('tabSites'), to: '/sites' },
              { key: 'articles', label: t('tabArticles'), to: '/archives' },
            ] as const
          ).map((item) => (
            <Link
              key={item.key}
              to={item.to}
              role="tab"
              aria-selected={tab === item.key}
              className={`segment-tab${tab === item.key ? ' active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>

      {tab === 'repos' && (
        <>
          <section className="card card-interactive reveal stagger-1">
            <p className="eyebrow">CONTRIBUTION GRAPH</p>
            <h2 className="card-title">GitHub 贡献热力图</h2>
            <GitHubHeatmap username="FireGuo1145" />
          </section>

          <section className="bento-grid">
            {featuredRepos.map((repo, index) => (
              <a
                key={repo.fullName}
                href={repo.url}
                target="_blank"
                rel="noreferrer"
                className={`card card-interactive reveal stagger-${Math.min(index + 1, 4)}`}
                style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
              >
                <div
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border)',
                      color: 'var(--text)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <GithubIcon size={20} />
                  </div>
                  <span className="arrow-nudge">
                    <ArrowUpRightIcon />
                  </span>
                </div>

                <div>
                  <h2 className="card-title">{repo.fullName}</h2>
                  <p className="card-text">{repo.description}</p>
                </div>

                <div className="tag-list" style={{ marginTop: 'auto' }}>
                  {repo.language && <span className="tag">{repo.language}</span>}
                  {repo.stars !== undefined && <span className="tag">★ {repo.stars}</span>}
                  <span className="tag">GitHub</span>
                </div>
              </a>
            ))}
          </section>

          <section className="card reveal stagger-3">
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
                  MORE REPOSITORIES
                </p>
                <h2 className="card-title" style={{ marginBottom: 0 }}>
                  其他 GitHub 仓库{otherRepos.length > 0 ? ` (${otherRepos.length})` : ''}
                </h2>
              </div>
              <a
                href="https://github.com/FireGuo1145?tab=repositories"
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary"
                style={{ padding: '6px 14px', fontSize: 13 }}
              >
                <span>全部仓库</span>
                <ArrowUpRightIcon size={14} />
              </a>
            </div>

            {loadingOther && <div className="heatmap-skeleton">正在拉取其他仓库列表...</div>}

            {!loadingOther && otherError && <div className="heatmap-skeleton">{otherError}</div>}

            {!loadingOther && !otherError && otherRepos.length === 0 && (
              <div className="heatmap-skeleton">暂无其他公开仓库</div>
            )}

            {!loadingOther && otherRepos.length > 0 && (
              <div className="featured-post-list">
                {otherRepos.map((repo) => (
                  <a
                    key={repo.fullName}
                    href={repo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="featured-post-item"
                  >
                    <span className="featured-post-rank" style={{ paddingTop: 3 }}>
                      <GithubIcon size={15} />
                    </span>
                    <div className="featured-post-body">
                      <div className="featured-post-title-row">
                        <span className="featured-post-title">{repo.name}</span>
                        <span className="arrow-nudge">
                          <ArrowUpRightIcon size={15} />
                        </span>
                      </div>
                      <p className="featured-post-excerpt">{repo.description}</p>
                      <div className="featured-post-meta">
                        {repo.language && <span className="tag">{repo.language}</span>}
                        {repo.stars !== undefined && <span>★ {repo.stars}</span>}
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {tab === 'sites' && (
        <>
          <section className="bento-grid">
            {sites.map((site, index) => (
              <a
                key={site.url}
                href={site.url}
                target="_blank"
                rel="noreferrer"
                className={`card card-interactive reveal stagger-${Math.min(index + 1, 4)}`}
                style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
              >
                <div
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                >
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 14,
                      background: site.accentBg,
                      color: site.accentColor,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {site.icon}
                  </div>
                  <span className="arrow-nudge">
                    <ArrowUpRightIcon />
                  </span>
                </div>

                <div>
                  <h2 className="card-title">{site.title}</h2>
                  <p className="card-text">{site.description}</p>
                </div>

                <div className="tag-list" style={{ marginTop: 'auto' }}>
                  <span className="tag">{site.url.replace(/^https?:\/\//, '')}</span>
                </div>
              </a>
            ))}
          </section>

          <FeaturedPosts />
        </>
      )}

      {tab === 'articles' && <PaginatedPosts />}
    </>
  )
}
