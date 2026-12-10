import type { ReactNode } from 'react'
import { ActivityIcon, ArrowUpRightIcon, BlogIcon, GitBranchIcon } from '../components/Icons.tsx'
import { FeaturedPosts } from '../components/FeaturedPosts.tsx'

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
]

export function SitesPage() {
  return (
    <>
      <div>
        <p className="eyebrow">MY WEBSITES</p>
        <h1 className="section-title">我的网站</h1>
        <p className="section-desc">我维护的个人站点与在线服务。</p>
      </div>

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
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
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
  )
}
