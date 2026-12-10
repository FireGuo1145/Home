import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { ArrowUpRightIcon, BlogIcon, GithubIcon, MailIcon, XIcon } from '../components/Icons.tsx'
import { SkillsCard } from '../components/SkillsCard.tsx'

const HRT_START_MS = new Date('2026-09-18T00:00:00+08:00').getTime()

function getHrtElapsed(nowMs: number) {
  const diff = Math.max(0, nowMs - HRT_START_MS)
  const totalSeconds = Math.floor(diff / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return { days, hours, minutes, seconds }
}

const infoCards = [
  { icon: '🍥', label: 'IDENTITY', value: 'MtF 小猫娘', sub: '保持热爱与好奇喵' },
  { icon: '🧠', label: 'MBTI', value: 'INTP', sub: '逻辑学家 · 喜欢刨根问底' },
  { icon: '🔧', label: 'BUILDING', value: '工具与框架', sub: '从零构建有趣应用' },
  { icon: '🚀', label: 'COMMUNITY', value: '开源探索者', sub: '积极拥抱开源世界' },
  { icon: '🌱', label: 'MINDSET', value: '持续学习', sub: '探索更多技术可能' },
]

const bioParagraphs = [
  '本人身高 175，体重不详（减肥中）。一只可爱的小猫娘喵！',
  '为人友好，来者不拒，情绪稳定，发怒阈值很高，只不过生气时会歇斯底里。线上社牛线下社恐，纯粹的技术宅。喜欢和陌生人交流以及独自娱乐，不习惯和很熟悉的朋友一块。',
  '主修后端，副修算法，喜欢研究各种创新的架构。最中意 JavaScript。',
  '爱好 ACG，喜欢捣鼓电脑。喜欢玩音游，所以同时喜欢听 Hardcore 音乐。闲时会写点小文章，所以有着使用 OC 命名项目的癖好。',
  '有点喜新厌旧，总是喜欢购置各种设备却总是在没钱的时候变卖。患有中度抑郁、GAD 和强迫性自我怀疑，有点缺爱。',
  '如果看不惯我，请离开喵。不要骂我，我会伤心的喵。',
]

export function HomePage() {
  const [elapsed, setElapsed] = useState<ReturnType<typeof getHrtElapsed> | null>(null)
  const [ocZoomOpen, setOcZoomOpen] = useState(false)
  const [ocScale, setOcScale] = useState(1)
  const [ocOffset, setOcOffset] = useState({ x: 0, y: 0 })
  const [ocDragging, setOcDragging] = useState(false)
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map())
  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null)
  const pinchStartRef = useRef<{
    dist: number
    scale: number
    midX: number
    midY: number
    origX: number
    origY: number
  } | null>(null)

  const resetLightboxTransform = () => {
    setOcScale(1)
    setOcOffset({ x: 0, y: 0 })
  }

  const handleLightboxPointerDown = (e: PointerEvent<HTMLImageElement>) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    setOcDragging(true)

    const pts = Array.from(pointersRef.current.values())
    if (pts.length === 1) {
      pinchStartRef.current = null
      dragStartRef.current = {
        x: pts[0].x,
        y: pts[0].y,
        origX: ocOffset.x,
        origY: ocOffset.y,
      }
    } else if (pts.length === 2) {
      dragStartRef.current = null
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)
      pinchStartRef.current = {
        dist: Math.max(1, dist),
        scale: ocScale,
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
        origX: ocOffset.x,
        origY: ocOffset.y,
      }
    }
  }

  const handleLightboxPointerMove = (e: PointerEvent<HTMLImageElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    const pts = Array.from(pointersRef.current.values())
    if (pts.length === 2 && pinchStartRef.current) {
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)
      const ratio = dist / pinchStartRef.current.dist
      const nextScale = Math.min(4, Math.max(0.5, Number((pinchStartRef.current.scale * ratio).toFixed(2))))
      const midX = (pts[0].x + pts[1].x) / 2
      const midY = (pts[0].y + pts[1].y) / 2
      setOcScale(nextScale)
      setOcOffset({
        x: pinchStartRef.current.origX + (midX - pinchStartRef.current.midX),
        y: pinchStartRef.current.origY + (midY - pinchStartRef.current.midY),
      })
    } else if (pts.length === 1 && dragStartRef.current) {
      setOcOffset({
        x: dragStartRef.current.origX + (pts[0].x - dragStartRef.current.x),
        y: dragStartRef.current.origY + (pts[0].y - dragStartRef.current.y),
      })
    }
  }

  const handleLightboxPointerUp = (e: PointerEvent<HTMLImageElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    pointersRef.current.delete(e.pointerId)

    const pts = Array.from(pointersRef.current.values())
    if (pts.length === 1) {
      pinchStartRef.current = null
      dragStartRef.current = {
        x: pts[0].x,
        y: pts[0].y,
        origX: ocOffset.x,
        origY: ocOffset.y,
      }
    } else {
      setOcDragging(false)
      dragStartRef.current = null
      pinchStartRef.current = null
    }
  }

  useEffect(() => {
    setElapsed(getHrtElapsed(Date.now()))
    const timer = window.setInterval(() => {
      setElapsed(getHrtElapsed(Date.now()))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!ocZoomOpen) {
      resetLightboxTransform()
      return
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOcZoomOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [ocZoomOpen])

  const pad = (n: number) => String(n).padStart(2, '0')

  return (
    <>
      <section className="card card-interactive reveal stagger-1">
        <p className="eyebrow">开发者 · Linux 爱好者 · 开源技术爱好者</p>
        <h1 className="hero-title">Hi there, I&apos;m FireGuo 👋</h1>
        <p className="hero-subtitle">
          一只 MtF 小猫娘，热爱编程与开源技术，喜欢折腾 Linux、研究底层原理，也喜欢从零开始构建有趣的项目喵！
        </p>

        <div className="btn-row">
          <Link to="/projects" className="btn btn-primary">
            <span>查看项目</span>
            <ArrowUpRightIcon />
          </Link>
          <a
            href="https://blog.fireguo.com"
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary"
          >
            <BlogIcon size={16} />
            <span>博客</span>
          </a>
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

      {/* 个人信息小卡片（含 HRT 实时计时） */}
      <section className="mini-card-grid">
        {infoCards.map((item, idx) => (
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

        <div className="mini-card reveal stagger-4">
          <span className="mini-card-icon">💊</span>
          <span className="mini-card-label">HRT TIMER</span>
          <span className="mini-card-value">
            {elapsed ? `第 ${elapsed.days} 天` : '计时中...'}
          </span>
          <span className="mini-card-sub" style={{ fontFamily: 'var(--font-mono)' }}>
            {elapsed
              ? `${pad(elapsed.hours)}:${pad(elapsed.minutes)}:${pad(elapsed.seconds)} · 自 2026/09/18`
              : '自 2026/09/18'}
          </span>
        </div>
      </section>

      {/* 技术栈：默认双行滚动图标，悬停/点击展开胶囊列表 */}
      <SkillsCard />

      {/* 个人自述（默认展开，位于底部） */}
      <section className="card card-interactive reveal stagger-4" style={{ padding: '24px 26px' }}>
        <p className="eyebrow" style={{ marginBottom: 12 }}>
          ABOUT ME · 碎碎念
        </p>
        <div className="bio-content">
          {bioParagraphs.map((line, idx) => (
            <p key={idx} className="card-text">
              {line}
            </p>
          ))}
        </div>
      </section>

      {/* 自设图（点击放大预览） */}
      <section className="card card-interactive reveal stagger-4" style={{ padding: 20 }}>
        <p className="eyebrow" style={{ marginBottom: 12 }}>
          PERSONA · 自设（点击放大）
        </p>
        <img
          src="/oc.webp"
          alt="FireGuo 自设"
          loading="lazy"
          onClick={() => setOcZoomOpen(true)}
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

      {ocZoomOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="lightbox-backdrop"
            onClick={() => setOcZoomOpen(false)}
            onWheel={(e) => {
              e.preventDefault()
              const delta = e.deltaY < 0 ? 0.18 : -0.18
              setOcScale((prev) => Math.min(4, Math.max(0.5, Number((prev + delta).toFixed(2)))))
            }}
            role="dialog"
            aria-modal="true"
            aria-label="自设大图预览"
          >
            <button
              type="button"
              className="lightbox-close"
              onClick={() => setOcZoomOpen(false)}
              aria-label="关闭预览"
            >
              ×
            </button>
            <img
              src="/oc.webp"
              alt="FireGuo 自设大图"
              draggable={false}
              className={`lightbox-img${ocDragging ? ' dragging' : ''}`}
              style={{
                transform: `translate3d(${ocOffset.x}px, ${ocOffset.y}px, 0) scale(${ocScale})`,
              }}
              onClick={(e) => e.stopPropagation()}
              onPointerDown={handleLightboxPointerDown}
              onPointerMove={handleLightboxPointerMove}
              onPointerUp={handleLightboxPointerUp}
              onPointerCancel={handleLightboxPointerUp}
              onDoubleClick={(e) => {
                e.stopPropagation()
                if (ocScale === 1 && ocOffset.x === 0 && ocOffset.y === 0) {
                  setOcScale(2)
                } else {
                  resetLightboxTransform()
                }
              }}
            />
            <div className="lightbox-zoom-pill" onClick={(e) => e.stopPropagation()}>
              <span>{Math.round(ocScale * 100)}%</span>
              {(ocScale !== 1 || ocOffset.x !== 0 || ocOffset.y !== 0) && (
                <button
                  type="button"
                  className="lightbox-reset-btn"
                  onClick={resetLightboxTransform}
                >
                  重置
                </button>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
