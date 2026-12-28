import { useEffect, useRef } from 'react'

interface Ripple {
  x: number
  y: number
  radius: number
  maxRadius: number
  alpha: number
  color: string
  lineWidth: number
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  decay: number
  color: string
}

function isDarkTheme(): boolean {
  return document.documentElement.getAttribute('data-theme') === 'dark'
}

function getSparkPalette(): string[] {
  if (isDarkTheme()) {
    return ['#fafafa', '#818cf8', '#34d399', '#c084fc', '#38bdf8']
  }
  return ['#18181b', '#6366f1', '#10b981', '#8b5cf6', '#0ea5e9']
}

function getRippleColor(): string {
  return isDarkTheme() ? 'rgba(250, 250, 250, 0.55)' : 'rgba(24, 24, 27, 0.42)'
}

export function CursorEffects() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reducedMotion.matches) return

    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d') ?? null
    if (!canvas || !ctx) return

    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    const resizeCanvas = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(window.innerWidth * dpr)
      canvas.height = Math.floor(window.innerHeight * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)

    const ripples: Ripple[] = []
    const sparks: Spark[] = []
    let fxRaf = 0

    const animateFx = () => {
      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr)

      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i]
        r.radius += (r.maxRadius - r.radius) * 0.18 + 0.65
        r.alpha *= 0.89
        if (r.alpha <= 0.02 || r.radius >= r.maxRadius) {
          ripples.splice(i, 1)
          continue
        }
        ctx.save()
        ctx.globalAlpha = r.alpha
        ctx.strokeStyle = r.color
        ctx.lineWidth = r.lineWidth
        ctx.beginPath()
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]
        s.x += s.vx
        s.y += s.vy
        s.vx *= 0.92
        s.vy *= 0.92
        s.vy += 0.04
        s.alpha -= s.decay
        s.size *= 0.975
        if (s.alpha <= 0.02 || s.size <= 0.3) {
          sparks.splice(i, 1)
          continue
        }
        ctx.save()
        ctx.globalAlpha = s.alpha
        ctx.fillStyle = s.color
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      if (ripples.length > 0 || sparks.length > 0) {
        fxRaf = window.requestAnimationFrame(animateFx)
      } else {
        ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr)
        fxRaf = 0
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      const x = e.clientX
      const y = e.clientY
      const palette = getSparkPalette()

      ripples.push({
        x,
        y,
        radius: 4,
        maxRadius: 36,
        alpha: 0.72,
        color: getRippleColor(),
        lineWidth: 1.5,
      })

      const count = 9
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45
        const speed = 1.8 + Math.random() * 2.4
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 1.8 + Math.random() * 1.8,
          alpha: 0.9,
          decay: 0.028 + Math.random() * 0.016,
          color: palette[Math.floor(Math.random() * palette.length)],
        })
      }

      if (!fxRaf) {
        fxRaf = window.requestAnimationFrame(animateFx)
      }
    }

    window.addEventListener('pointerdown', onPointerDown, { passive: true })

    return () => {
      window.removeEventListener('resize', resizeCanvas)
      window.removeEventListener('pointerdown', onPointerDown)
      if (fxRaf) window.cancelAnimationFrame(fxRaf)
    }
  }, [])

  return <canvas ref={canvasRef} className="click-fx-canvas" aria-hidden="true" />
}
