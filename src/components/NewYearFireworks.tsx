import { useEffect, useRef } from 'react'

interface FireworkParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  decay: number
  color: string
  trailX: number
  trailY: number
}

const CANVAS_HEIGHT = 260

function getPalette(): string[] {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark'
  if (isDark) {
    return ['#f87171', '#fbbf24', '#fb923c', '#f472b6', '#fde047', '#60a5fa']
  }
  return ['#ef4444', '#f59e0b', '#f97316', '#ec4899', '#eab308', '#6366f1']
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

    const particles: FireworkParticle[] = []
    let rafId = 0
    let spawnTimer = 0

    const burst = (customX?: number) => {
      const palette = getPalette()
      const baseColor = palette[Math.floor(Math.random() * palette.length)]
      const accentColor = palette[Math.floor(Math.random() * palette.length)]
      const cx = customX ?? Math.max(48, Math.min(width - 48, width * (0.08 + Math.random() * 0.84)))
      const cy = 26 + Math.random() * 120
      const count = 28 + Math.floor(Math.random() * 12)

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25
        const speed = 1.2 + Math.random() * 2.8
        particles.push({
          x: cx,
          y: cy,
          trailX: cx,
          trailY: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 1.4 + Math.random() * 1.4,
          alpha: 0.9,
          decay: 0.014 + Math.random() * 0.012,
          color: i % 3 === 0 ? accentColor : baseColor,
        })
      }

      if (!rafId) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    const tick = () => {
      ctx.clearRect(0, 0, width, CANVAS_HEIGHT)

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.trailX = p.x
        p.trailY = p.y
        p.x += p.vx
        p.y += p.vy
        p.vx *= 0.96
        p.vy *= 0.96
        p.vy += 0.032
        p.alpha -= p.decay

        if (p.alpha <= 0.02 || p.y > CANVAS_HEIGHT + 12) {
          particles.splice(i, 1)
          continue
        }

        ctx.save()
        ctx.globalAlpha = p.alpha * 0.55
        ctx.strokeStyle = p.color
        ctx.lineWidth = p.size * 0.9
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(p.trailX, p.trailY)
        ctx.lineTo(p.x, p.y)
        ctx.stroke()

        ctx.globalAlpha = p.alpha * 0.85
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      if (particles.length > 0) {
        rafId = window.requestAnimationFrame(tick)
      } else {
        ctx.clearRect(0, 0, width, CANVAS_HEIGHT)
        rafId = 0
      }
    }

    const scheduleNext = () => {
      const delay = 650 + Math.random() * 750
      spawnTimer = window.setTimeout(() => {
        if (!document.hidden) {
          burst()
          if (Math.random() < 0.35) {
            window.setTimeout(() => {
              if (!document.hidden) burst()
            }, 180 + Math.random() * 220)
          }
        }
        scheduleNext()
      }, delay)
    }

    // 进站迎新三连放
    const initTimer1 = window.setTimeout(() => {
      if (!document.hidden) burst(width * 0.22)
    }, 220)
    const initTimer2 = window.setTimeout(() => {
      if (!document.hidden) burst(width * 0.52)
    }, 520)
    const initTimer3 = window.setTimeout(() => {
      if (!document.hidden) burst(width * 0.78)
    }, 820)
    scheduleNext()

    return () => {
      window.removeEventListener('resize', resize)
      window.clearTimeout(initTimer1)
      window.clearTimeout(initTimer2)
      window.clearTimeout(initTimer3)
      window.clearTimeout(spawnTimer)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [])

  return <canvas ref={canvasRef} className="newyear-fireworks-canvas" aria-hidden="true" />
}
