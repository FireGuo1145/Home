import { ArrowUpRightIcon } from '../components/Icons.tsx'
import { friendLinks } from '../data/links.js'

export function LinksPage() {
  return (
    <>
      <div>
        <p className="eyebrow">FRIENDS</p>
        <h1 className="section-title">友情链接</h1>
        <p className="section-desc">一些有趣的朋友与常逛的站点。</p>
      </div>

      <section className="bento-grid">
        {friendLinks.map((link, index) => (
          <a
            key={link.url}
            href={link.url}
            target="_blank"
            rel="noreferrer"
            className={`card card-interactive reveal stagger-${Math.min(index + 1, 4)}`}
            style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 22 }}
          >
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
                  flexShrink: 0,
                  border: '1px solid var(--border)',
                }}
              />
            ) : (
              <div className="avatar" style={{ width: 48, height: 48 }}>
                {link.name.slice(0, 2).toUpperCase()}
              </div>
            )}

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
        ))}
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
    </>
  )
}
