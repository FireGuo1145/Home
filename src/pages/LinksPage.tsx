import { useEffect, useState } from 'react'
import { ArrowUpRightIcon, GithubIcon } from '../components/Icons.tsx'
import { friendLinks } from '../data/links.js'

const NEW_LINK_ISSUE_URL =
  'https://github.com/FireGuo1145/Home/issues/new?title=%E7%94%B3%E8%AF%B7%E5%8F%8B%E9%93%BE&body=%E7%AB%99%E7%82%B9%E5%90%8D%E7%A7%B0%EF%BC%9A%0A%E7%AB%99%E7%82%B9%E6%8F%8F%E8%BF%B0%EF%BC%9A%0A%E7%AB%99%E7%82%B9%E5%9C%B0%E5%9D%80%EF%BC%9A%0A%E7%AB%99%E7%82%B9%E5%A4%B4%E5%83%8F%EF%BC%9A'

type ReachStatus = 'checking' | 'online' | 'offline'

async function checkSiteReachable(url: string, timeoutMs = 6000): Promise<boolean> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    await fetch(url, {
      mode: 'no-cors',
      cache: 'no-store',
      signal: controller.signal,
    })
    return true
  } catch {
    return false
  } finally {
    window.clearTimeout(timer)
  }
}

export function LinksPage() {
  const [statusMap, setStatusMap] = useState<Record<string, ReachStatus>>(() =>
    Object.fromEntries(friendLinks.map((l) => [l.url, 'checking' as const])),
  )

  useEffect(() => {
    let cancelled = false

    const runClientFallback = () => {
      friendLinks.forEach((link) => {
        void checkSiteReachable(link.url).then((ok) => {
          if (cancelled) return
          setStatusMap((prev) => ({
            ...prev,
            [link.url]: ok ? 'online' : 'offline',
          }))
        })
      })
    }

    fetch('/api/links-status')
      .then(async (res) => {
        if (!res.ok) throw new Error('API unavailable')
        const ct = res.headers.get('content-type') || ''
        if (!ct.includes('application/json')) throw new Error('Not JSON')
        const data = (await res.json()) as { statuses?: Record<string, ReachStatus> }
        if (!data.statuses) throw new Error('Invalid payload')
        if (!cancelled) {
          setStatusMap((prev) => ({ ...prev, ...data.statuses }))
        }
      })
      .catch(() => {
        if (!cancelled) runClientFallback()
      })

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <>
      <div>
        <p className="eyebrow">FRIENDS</p>
        <h1 className="section-title">友情链接</h1>
        <p className="section-desc">一些有趣的朋友与常逛的站点。</p>
      </div>

      <section className="bento-grid">
        {friendLinks.map((link, index) => {
          const status = statusMap[link.url] ?? 'checking'
          const statusTitle =
            status === 'online'
              ? '站点可访问'
              : status === 'offline'
                ? '站点暂时无法访问'
                : '正在检测可访问性...'

          return (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noreferrer"
              className={`card card-interactive reveal stagger-${Math.min(index + 1, 4)}`}
              style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 22 }}
            >
              <div className="link-avatar-wrap">
                {link.avatar ? (
                  <img
                    src={link.avatar}
                    alt={link.name}
                    loading="lazy"
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 14,
                      objectFit: 'cover',
                      display: 'block',
                      border: '1px solid var(--border)',
                    }}
                  />
                ) : (
                  <div className="avatar" style={{ width: 48, height: 48 }}>
                    {link.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <span
                  className={`link-status-dot ${status}`}
                  title={statusTitle}
                  aria-label={statusTitle}
                />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <h2
                    className="card-title"
                    style={{
                      marginBottom: 0,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {link.name}
                  </h2>
                  <span className="arrow-nudge">
                    <ArrowUpRightIcon />
                  </span>
                </div>
                <p
                  className="card-text"
                  style={{
                    marginTop: 4,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {link.description}
                </p>
              </div>
            </a>
          )
        })}
      </section>

      <section className="card reveal stagger-3">
        <p className="eyebrow">SITE INFO</p>
        <h2 className="card-title">本站信息</h2>
        <div className="info-list">
          <div className="info-item">
            <span className="card-text">站点名称</span>
            <span style={{ fontWeight: 500, fontSize: 14 }}>FireGuoの小窝</span>
          </div>
          <div className="info-item">
            <span className="card-text">站点描述</span>
            <span style={{ fontWeight: 500, fontSize: 14 }}>沧海桑田，人也是</span>
          </div>
          <div className="info-item">
            <span className="card-text">站点地址</span>
            <span className="info-meta">https://fireguo.com</span>
          </div>
          <div className="info-item">
            <span className="card-text">站点头像</span>
            <span className="info-meta">https://fireguo.com/logo.png</span>
          </div>
        </div>
      </section>

      <section className="card card-interactive reveal stagger-4">
        <p className="eyebrow">APPLY</p>
        <h2 className="card-title">申请友链</h2>
        <p className="card-text">
          欢迎交换友链！请在 GitHub 仓库提交 Issue，附上你的站点名称、描述、地址与头像链接。
        </p>
        <div className="btn-row">
          <a
            href={NEW_LINK_ISSUE_URL}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary"
          >
            <GithubIcon />
            <span>提交 Issue 申请友链</span>
            <ArrowUpRightIcon />
          </a>
        </div>
      </section>
    </>
  )
}
