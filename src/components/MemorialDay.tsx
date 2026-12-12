import { useEffect, useRef, useState } from 'react'

/**
 * 国家公祭日（12 月 13 日，南京大屠杀死难者国家公祭日）。
 *
 * - 当天整站灰度：由 index.html 的内联脚本在首帧前给 <html> 打上 data-memorial，
 *   这里在挂载后再兜底一次，避免内联脚本被拦截时漏掉。
 * - 弹窗只在「整页进入」时出现一次：本组件挂在 MainLayout 上，站内路由切换
 *   （Pjax）不会重新挂载，所以不会重复弹。
 * - 服务端预渲染时不输出任何内容（首帧 state 为 false），静态 HTML 永远干净。
 */

const MEMORIAL_ATTR = 'data-memorial'

function formatParts(timeZone: string) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
}

function getMonthDay(): { month: number; day: number } {
  for (const tz of ['Asia/Shanghai', 'UTC']) {
    try {
      const parts = formatParts(tz)
      const find = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
      const month = Number(find('month'))
      const day = Number(find('day'))
      if (month && day) return { month, day }
    } catch {
      /* 换下一个时区 */
    }
  }
  const now = new Date()
  return { month: now.getMonth() + 1, day: now.getDate() }
}

function isMemorialDay(): boolean {
  if (typeof window === 'undefined') return false
  // 预览开关：?memorial=1 强制开启，?memorial=0 强制关闭
  const override = new URLSearchParams(window.location.search).get('memorial')
  if (override === '1') return true
  if (override === '0') return false
  const { month, day } = getMonthDay()
  return month === 12 && day === 13
}

function applyMemorialMode(active: boolean) {
  if (typeof document === 'undefined') return
  if (active) document.documentElement.setAttribute(MEMORIAL_ATTR, '')
  else document.documentElement.removeAttribute(MEMORIAL_ATTR)
}

export function MemorialDay() {
  const [active, setActive] = useState(false)
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!isMemorialDay()) {
      applyMemorialMode(false)
      return
    }
    applyMemorialMode(true)
    setActive(true)
    setOpen(true)
  }, [])

  useEffect(() => {
    if (!open) return
    buttonRef.current?.focus()
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [open])

  if (!active || !open) return null

  return (
    <div className="memorial-backdrop" role="presentation">
      <div
        className="memorial-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="memorial-title"
        aria-describedby="memorial-body"
      >
        <button
          type="button"
          className="memorial-close"
          onClick={() => setOpen(false)}
          aria-label="关闭"
          title="关闭"
        >
          ×
        </button>
        <div className="memorial-rule" aria-hidden="true" />
        <p className="memorial-eyebrow">12 · 13　南京大屠杀死难者国家公祭日</p>
        <h2 className="memorial-title" id="memorial-title">
          勿忘国耻　铭记历史
        </h2>
        <div className="memorial-body" id="memorial-body">
          <p>一九三七年十二月十三日，南京城破，三十万同胞罹难。</p>
          <p>山河有泪，日月无光。此痛此耻，不敢忘，不能忘。</p>
          <p>昭昭前事，惕惕后人。铭记，不是为了延续仇恨，而是为了不再重演。</p>
        </div>
        <div className="memorial-actions">
          <button
            ref={buttonRef}
            type="button"
            className="memorial-btn"
            onClick={() => setOpen(false)}
          >
            为遇难同胞默哀 · 铭记历史
          </button>
        </div>
      </div>
    </div>
  )
}
