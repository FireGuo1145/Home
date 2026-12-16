import { useEffect, useState } from 'react'
import { ArrowUpRightIcon, GithubIcon } from '../components/Icons.tsx'
import { friendLinks } from '../data/links.js'
import { FriendsMoments } from '../components/FriendsMoments.tsx'
import { TwikooComments } from '../components/TwikooComments.tsx'
import { useI18n } from '../i18n/index.tsx'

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
  const { t } = useI18n()
  const [tab, setTab] = useState<'links' | 'moments' | 'guestbook'>('links')
  const [statusMap, setStatusMap] = useState<Record<string, ReachStatus>>(() =>
    Object.fromEntries(friendLinks.map((l) => [l.url, 'checking' as const])),
  )
  useEffect(() => {
    let cancelled = false
    friendLinks.forEach((link) => {
      void checkSiteReachable(link.url).then((reachable) => {
        if (cancelled) return
        setStatusMap((previous) => ({
          ...previous,
          [link.url]: reachable ? 'online' : 'offline',
        }))
      })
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
          <p className="eyebrow">FRIENDS</p>
          <h1 className="section-title">{t('linksTitle')}</h1>
          <p className="section-desc">{t('linksDesc')}</p>
        </div>

        <div className="segment-tabs" role="tablist" aria-label={t('linksTitle')}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'links'}
            className={`segment-tab${tab === 'links' ? ' active' : ''}`}
            onClick={() => setTab('links')}
          >
            {t('tabLinks')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'moments'}
            className={`segment-tab${tab === 'moments' ? ' active' : ''}`}
            onClick={() => setTab('moments')}
          >
            {t('tabMoments')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'guestbook'}
            className={`segment-tab${tab === 'guestbook' ? ' active' : ''}`}
            onClick={() => setTab('guestbook')}
          >
            {t('tabGuestbook')}
          </button>
        </div>
      </div>

      {tab === 'links' ? (
        <>
          <section className="bento-grid">
            {friendLinks.map((link, index) => {
              const status = statusMap[link.url] ?? 'checking'
              const statusTitle =
                status === 'online'
                  ? t('linkOnline')
                  : status === 'offline'
                    ? t('linkOffline')
                    : t('linkChecking')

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
            <h2 className="card-title">{t('siteInfoTitle')}</h2>
            <div className="info-list">
              <div className="info-item">
                <span className="card-text">{t('infoName')}</span>
                <span style={{ fontWeight: 500, fontSize: 14 }}>{t('siteName')}</span>
              </div>
              <div className="info-item">
                <span className="card-text">{t('infoDesc')}</span>
                <span style={{ fontWeight: 500, fontSize: 14 }}>{t('siteDesc')}</span>
              </div>
              <div className="info-item">
                <span className="card-text">{t('infoUrl')}</span>
                <span className="info-meta">https://fireguo.com</span>
              </div>
              <div className="info-item">
                <span className="card-text">{t('infoAvatar')}</span>
                <span className="info-meta">https://fireguo.com/logo.png</span>
              </div>
            </div>
          </section>

          <section className="card card-interactive reveal stagger-4">
            <p className="eyebrow">APPLY</p>
            <h2 className="card-title">{t('applyTitle')}</h2>
            <p className="card-text">{t('applyDesc')}</p>
            <div className="btn-row">
              <a
                href={NEW_LINK_ISSUE_URL}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary"
              >
                <GithubIcon />
                <span>{t('applyBtn')}</span>
                <ArrowUpRightIcon />
              </a>
            </div>
            <p className="card-text" style={{ marginTop: 14 }}>
              {t('applyCommentHint')}
            </p>
          </section>
          <TwikooComments path="/links/apply" />
        </>
      ) : tab === 'moments' ? (
        <FriendsMoments />
      ) : (
        <>
          <p className="section-desc">{t('guestbookDesc')}</p>
          <TwikooComments path="/guestbook" eyebrow="GUESTBOOK" title={t('tabGuestbook')} />
        </>
      )}
    </>
  )
}
