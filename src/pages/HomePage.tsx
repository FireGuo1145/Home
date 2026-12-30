import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowUpRightIcon, BlogIcon, GithubIcon, MailIcon, XIcon } from '../components/Icons.tsx'
import { openImageLightbox } from '../components/ImageLightbox.tsx'
import { SkillsCard } from '../components/SkillsCard.tsx'
import { useI18n } from '../i18n/index.tsx'

type ProfileTab = 'fireguo' | 'hana'

const BEP20_ADDRESS = '0x8Ac848dcdA093192512BF453a6d2FB5D0eedE6cE'

const bioParagraphs = [
  '本人身高 175，体重不详（减肥中）。',
  '为人友好，来者不拒，情绪稳定，发怒阈值很高，只不过生气时会歇斯底里。线上社牛线下社恐，纯粹的技术宅。喜欢和陌生人交流以及独自娱乐，不习惯和很熟悉的朋友一块。',
  '主修后端，副修算法，喜欢研究各种创新的架构。最中意 JavaScript。',
  '爱好 ACG，喜欢捣鼓电脑。喜欢玩音游，所以同时喜欢听 Hardcore 音乐。闲时会写点小文章，所以有着使用 OC 命名项目的癖好。',
  '患有中度抑郁、GAD 和强迫症。',
  '如果看不惯我，请离开喵。不要骂我，我会伤心的喵。',
]

export function HomePage() {
  const { t } = useI18n()
  const [activeTab, setActiveTab] = useState<ProfileTab>('fireguo')
  const [copiedWallet, setCopiedWallet] = useState(false)
  const copyTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
    }
  }, [])

  const handleCopyWallet = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(BEP20_ADDRESS)
      } else {
        const input = document.createElement('input')
        input.value = BEP20_ADDRESS
        document.body.appendChild(input)
        input.select()
        document.execCommand('copy')
        document.body.removeChild(input)
      }
      setCopiedWallet(true)
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => setCopiedWallet(false), 1800)
    } catch {
      // ignore
    }
  }

  const localizedCards = [
    { icon: '🧠', label: 'MBTI', value: 'INTP', sub: t('cardMbtiSub') },
    { icon: '🔧', label: 'BUILDING', value: t('cardBuildVal'), sub: t('cardBuildSub') },
    { icon: '🚀', label: 'COMMUNITY', value: t('cardCommVal'), sub: t('cardCommSub') },
    { icon: '🌱', label: 'MINDSET', value: t('cardMindVal'), sub: t('cardMindSub') },
  ]

  const hanaCards = [
    { icon: '🐱', label: 'TYPE', value: t('hanaCardTypeVal'), sub: t('hanaCardTypeSub') },
    { icon: '🎧', label: 'LIKES', value: t('hanaCardLikesVal'), sub: t('hanaCardLikesSub') },
    { icon: '🫧', label: 'VIBE', value: t('hanaCardVibeVal'), sub: t('hanaCardVibeSub') },
    {
      icon: '🪫',
      label: 'SOCIAL BATTERY',
      value: t('hanaCardEnergyVal'),
      sub: t('hanaCardEnergySub'),
      showBattery: true,
    },
  ]

  const hanaTags = [
    t('hanaTagTulpa'),
    t('hanaTagCat'),
    t('hanaTagClingy'),
    t('hanaTagMusic'),
    t('hanaTagShy'),
    t('hanaTagLowEnergy'),
  ]

  const hanaBioParagraphs = [t('hanaBioP1'), t('hanaBioP2'), t('hanaBioP3'), t('hanaBioP4')]

  return (
    <>
      <section className="card card-interactive reveal stagger-1">
        <p className="eyebrow">{t('heroEyebrow')}</p>
        <h1 className="hero-title">Hi there, I&apos;m FireGuo 👋</h1>
        <p className="hero-subtitle">{t('heroSubtitle')}</p>

        <div className="btn-row">
          <Link to="/projects" className="btn btn-primary">
            <span>{t('btnViewProjects')}</span>
            <ArrowUpRightIcon />
          </Link>
          <Link to="/archives" className="btn btn-secondary">
            <BlogIcon size={16} />
            <span>{t('btnArticles')}</span>
          </Link>
          <a
            href="https://github.com/FireGuo1145"
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary"
          >
            <GithubIcon />
            <span>GitHub</span>
          </a>
          <a href="mailto:fireguo@flweb.cn" className="btn btn-secondary">
            <MailIcon />
            <span>fireguo@flweb.cn</span>
          </a>
          <a
            href="https://x.com/FireGuo114514"
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary"
          >
            <XIcon />
            <span>X</span>
          </a>
        </div>
      </section>

      {/* FireGuo / 羽奈（Tulpa）档案切换 */}
      <div className="profile-tab-bar reveal stagger-2">
        <span className="eyebrow" style={{ marginBottom: 0 }}>
          {activeTab === 'fireguo' ? t('homeTabHintSelf') : t('homeTabHintHana')}
        </span>

        <div className="segment-tabs" role="tablist" aria-label={t('homeTabAria')}>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'fireguo'}
            className={`segment-tab${activeTab === 'fireguo' ? ' active' : ''}`}
            onClick={() => setActiveTab('fireguo')}
          >
            {t('homeTabSelf')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'hana'}
            className={`segment-tab${activeTab === 'hana' ? ' active' : ''}`}
            onClick={() => setActiveTab('hana')}
          >
            🐱 {t('homeTabHana')}
          </button>
        </div>
      </div>

      {activeTab === 'fireguo' ? (
        <div key="fireguo" className="profile-tab-panel" role="tabpanel">
          {/* 个人信息小卡片 */}
          <section className="mini-card-grid">
            {localizedCards.map((item, idx) => (
              <div
                key={item.label}
                className={`mini-card reveal stagger-${Math.min((idx % 4) + 1, 4)}`}
              >
                <span className="mini-card-icon">{item.icon}</span>
                <span className="mini-card-label">{item.label}</span>
                <span className="mini-card-value">{item.value}</span>
                <span className="mini-card-sub">{item.sub}</span>
              </div>
            ))}
          </section>

          {/* 技术栈：默认双行滚动图标，悬停/点击展开胶囊列表 */}
          <SkillsCard />

          {/* 个人自述 */}
          <section
            className="card card-interactive reveal stagger-4"
            style={{ padding: '24px 26px' }}
          >
            <p className="eyebrow" style={{ marginBottom: 12 }}>
              {t('bioEyebrow')}
            </p>
            <div className="bio-content">
              {bioParagraphs.map((line, idx) => (
                <p key={idx} className="card-text">
                  {line}
                </p>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div key="hana" className="profile-tab-panel" role="tabpanel">
          {/* 羽奈特质小卡片 */}
          <section className="mini-card-grid">
            {hanaCards.map((item, idx) => (
              <div
                key={item.label}
                className={`mini-card reveal stagger-${Math.min((idx % 4) + 1, 4)}`}
              >
                <span className="mini-card-icon">{item.icon}</span>
                <span className="mini-card-label">{item.label}</span>
                <span className="mini-card-value">{item.value}</span>
                {item.showBattery && (
                  <div className="hana-battery-meter" aria-hidden="true">
                    <span className="hana-battery-shell">
                      <span className="hana-battery-fill" />
                    </span>
                    <span className="hana-battery-text">LOW</span>
                  </div>
                )}
                <span className="mini-card-sub">{item.sub}</span>
              </div>
            ))}
          </section>

          {/* 羽奈简介 */}
          <section
            className="card card-interactive reveal stagger-3"
            style={{ padding: '24px 26px' }}
          >
            <p className="eyebrow" style={{ marginBottom: 6 }}>
              {t('hanaBioEyebrow')}
            </p>
            <h2 className="card-title" style={{ marginBottom: 12 }}>
              {t('hanaBioTitle')}
            </h2>
            <div className="bio-content">
              {hanaBioParagraphs.map((line, idx) => (
                <p key={idx} className="card-text">
                  {line}
                </p>
              ))}
            </div>
            <div className="hana-tag-list">
              {hanaTags.map((tag) => (
                <span key={tag} className="hana-tag">
                  #{tag}
                </span>
              ))}
            </div>
          </section>

          {/* 羽奈设定图（点击放大预览） */}
          <section className="card card-interactive reveal stagger-4" style={{ padding: 20 }}>
            <p className="eyebrow" style={{ marginBottom: 12 }}>
              {t('personaEyebrow')}
            </p>
            <img
              src="/oc.webp"
              alt={t('personaAlt')}
              loading="lazy"
              onClick={(e) => {
                const img = e.currentTarget
                void openImageLightbox([
                  {
                    src: img.currentSrc || '/oc.webp',
                    alt: t('personaAlt'),
                    element: img,
                  },
                ])
              }}
              style={{
                display: 'block',
                width: '100%',
                height: 'auto',
                borderRadius: 16,
                border: '1px solid var(--border)',
                cursor: 'zoom-in',
              }}
            />
          </section>
        </div>
      )}

      {/* 请我喝杯咖啡 */}
      <section className="card card-interactive coffee-card reveal stagger-4">
        <div className="coffee-head">
          <div>
            <p className="eyebrow" style={{ marginBottom: 6 }}>
              {t('coffeeEyebrow')}
            </p>
            <h2 className="card-title" style={{ marginBottom: 6 }}>
              ☕ {t('coffeeTitle')}
            </h2>
            <p className="card-text">{t('coffeeDesc')}</p>
          </div>
        </div>

        <div className="coffee-wallet-row">
          <div className="coffee-wallet-info">
            <span className="coffee-network-badge">BEP20</span>
            <code className="coffee-address" title={BEP20_ADDRESS}>
              {BEP20_ADDRESS}
            </code>
          </div>
          <button
            type="button"
            className={`btn ${copiedWallet ? 'btn-secondary coffee-copy-btn copied' : 'btn-primary coffee-copy-btn'}`}
            onClick={() => void handleCopyWallet()}
          >
            {copiedWallet ? t('coffeeCopied') : t('coffeeCopy')}
          </button>
        </div>
      </section>
    </>
  )
}
