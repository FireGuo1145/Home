import { useEffect, useRef } from 'react'

interface TrailPoint {
  x: number
  y: number
}

interface Rocket {
  x: number
  y: number
  vx: number
  vy: number
  targetY: number
  color: string
  trail: TrailPoint[]
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  alpha: number
  decay: number
  size: number
  color: string
  gravity: number
  drag: number
  twinkle: boolean
  trail: TrailPoint[]
}

const CANVAS_HEIGHT = 320

const DARK_PALETTES = [
  ['#fbbf24', '#fde047', '#fff7ed'], // 鎏金
  ['#f87171', '#fb923c', '#fde68a'], // 新年红金
  ['#f472b6', '#c084fc', '#fbcfe8'], // 樱粉紫
  ['#38bdf8', '#818cf8', '#e0f2fe'], // 星河蓝
  ['#34d399', '#fbbf24', '#fef3c7'], // 翠金
]

const LIGHT_PALETTES = [
  ['#d97706', '#f59e0b', '#fb923c'], // 暖金
  ['#dc2626', '#f97316', '#f59e0b'], // 朱红金
  ['#db2777', '#9333ea', '#f472b6'], // 玫粉紫
  ['#2563eb', '#6366f1', '#0ea5e9'], // 晴空蓝
  ['#059669', '#d97706', '#10b981'], // 翡翠金
]

function pickPalette(): string[] {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark'
  const list = isDark ? DARK_PALETTES : LIGHT_PALETTES
  return list[Math.floor(Math.random() * list.length)]
}

export function NewYearFireworks() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d') ?? null
    if (!canvas || !ctx) return

    let width = window.innerWidth
    let dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      width = window.innerWidth
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(CANVAS_HEIGHT * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const rockets: Rocket[] = []
    const sparks: Spark[] = []
    let rafId = 0
    let spawnTimer = 0
    const extraTimers = new Set<number>()

    const ensureLoop = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    const burst = (cx: number, cy: number, primaryColor: string) => {
      const palette = pickPalette()
      const outerCount = 34 + Math.floor(Math.random() * 14)
      const isWillow = Math.random() < 0.35

      // 外层：一束一束放射状长光丝
      for (let i = 0; i < outerCount; i++) {
        const angle = (Math.PI * 2 * i) / outerCount + (Math.random() - 0.5) * 0.14
        const speed = (isWillow ? 2.2 : 2.6) + Math.random() * 2.2
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 0.95,
          decay: isWillow ? 0.011 + Math.random() * 0.007 : 0.014 + Math.random() * 0.009,
          size: isWillow ? 1.5 : 1.7 + Math.random() * 0.8,
          color: i % 4 === 0 ? palette[2] : i % 2 === 0 ? primaryColor : palette[1],
          gravity: isWillow ? 0.055 : 0.036,
          drag: isWillow ? 0.968 : 0.955,
          twinkle: Math.random() < 0.45,
          trail: [{ x: cx, y: cy }],
        })
      }

      // 内层：小花心第二束
      const innerCount = 14
      for (let i = 0; i < innerCount; i++) {
        const angle = (Math.PI * 2 * i) / innerCount + Math.random() * 0.2
        const speed = 1.0 + Math.random() * 1.1
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 0.92,
          decay: 0.02 + Math.random() * 0.01,
          size: 1.3,
          color: palette[2],
          gravity: 0.026,
          drag: 0.95,
          twinkle: true,
          trail: [{ x: cx, y: cy }],
        })
      }

      ensureLoop()
    }

    const launch = (customX?: number) => {
      const palette = pickPalette()
      const startX =
        customX ?? Math.max(60, Math.min(width - 60, width * (0.1 + Math.random() * 0.8)))
      const startY = CANVAS_HEIGHT - 8
      const targetY = 42 + Math.random() * 105
      const riseDist = startY - targetY
      const vy = -Math.sqrt(2 * 0.14 * riseDist)
      const vx = (Math.random() - 0.5) * 1.2

      rockets.push({
        x: startX,
        y: startY,
        vx,
        vy,
        targetY,
        color: palette[0],
        trail: [{ x: startX, y: startY }],
      })

      ensureLoop()
    }

    const drawTrail = (trail: TrailPoint[], color: string, lineWidth: number, alpha: number) => {
      if (trail.length < 2) return
      for (let j = 1; j < trail.length; j++) {
        const ratio = j / (trail.length - 1)
        ctx.save()
        ctx.globalAlpha = alpha * ratio * 0.72
        ctx.strokeStyle = color
        ctx.lineWidth = Math.max(0.6, lineWidth * ratio)
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(trail[j - 1].x, trail[j - 1].y)
        ctx.lineTo(trail[j].x, trail[j].y)
        ctx.stroke()
        ctx.restore()
      }
    }

    const tick = () => {
      ctx.clearRect(0, 0, width, CANVAS_HEIGHT)

      // 1. 升空光束
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]
        r.x += r.vx
        r.y += r.vy
        r.vy += 0.14
        r.trail.push({ x: r.x, y: r.y })
        if (r.trail.length > 9) r.trail.shift()

        drawTrail(r.trail, r.color, 2.2, 0.9)

        ctx.save()
        ctx.globalAlpha = 0.95
        ctx.fillStyle = r.color
        ctx.beginPath()
        ctx.arc(r.x, r.y, 2, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()

        if (r.vy >= -0.4 || r.y <= r.targetY) {
          rockets.splice(i, 1)
          burst(r.x, r.y, r.color)
        }
      }

      // 2. 绽放光丝束
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]
        s.x += s.vx
        s.y += s.vy
        s.vx *= s.drag
        s.vy *= s.drag
        s.vy += s.gravity
        s.alpha -= s.decay
        s.trail.push({ x: s.x, y: s.y })
        if (s.trail.length > 8) s.trail.shift()

        if (s.alpha <= 0.02 || s.y > CANVAS_HEIGHT + 24) {
          sparks.splice(i, 1)
          continue
        }

        const flicker = s.twinkle && s.alpha < 0.55 ? (Math.random() > 0.35 ? 1 : 0.25) : 1
        const drawAlpha = s.alpha * flicker

        drawTrail(s.trail, s.color, s.size, drawAlpha)

        ctx.save()
        ctx.globalAlpha = drawAlpha * 0.92
        ctx.fillStyle = s.color
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.size * 0.85, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      if (rockets.length > 0 || sparks.length > 0) {
        rafId = window.requestAnimationFrame(tick)
      } else {
        ctx.clearRect(0, 0, width, CANVAS_HEIGHT)
        rafId = 0
      }
    }

    const scheduleNext = () => {
      const delay = 700 + Math.random() * 850
      spawnTimer = window.setTimeout(() => {
        if (!document.hidden) {
          launch()
          if (Math.random() < 0.4) {
            const sub = window.setTimeout(() => {
              extraTimers.delete(sub)
              if (!document.hidden) launch()
            }, 180 + Math.random() * 240)
            extraTimers.add(sub)
          }
        }
        scheduleNext()
      }, delay)
    }

    // 进站齐射三束迎新
    const t1 = window.setTimeout(() => {
      if (!document.hidden) launch(width * 0.24)
    }, 180)
    const t2 = window.setTimeout(() => {
      if (!document.hidden) launch(width * 0.52)
    }, 460)
    const t3 = window.setTimeout(() => {
      if (!document.hidden) launch(width * 0.78)
    }, 760)
    scheduleNext()

    return () => {
      window.removeEventListener('resize', resize)
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
      window.clearTimeout(spawnTimer)
      for (const id of extraTimers) window.clearTimeout(id)
      extraTimers.clear()
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [])

  return <canvas ref={canvasRef} className="newyear-fireworks-canvas" aria-hidden="true" />
}
