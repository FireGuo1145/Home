import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'

interface ImageLightboxProps {
  src: string | null
  alt?: string
  onClose: () => void
}

export function ImageLightbox({ src, alt = '图片大图预览', onClose }: ImageLightboxProps) {
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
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

  const resetTransform = () => {
    setScale(1)
    setOffset({ x: 0, y: 0 })
  }

  useEffect(() => {
    if (!src) {
      resetTransform()
      return
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [src, onClose])

  if (!src || typeof document === 'undefined') return null

  const handlePointerDown = (e: PointerEvent<HTMLImageElement>) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    setDragging(true)

    const pts = Array.from(pointersRef.current.values())
    if (pts.length === 1) {
      pinchStartRef.current = null
      dragStartRef.current = { x: pts[0].x, y: pts[0].y, origX: offset.x, origY: offset.y }
    } else if (pts.length === 2) {
      dragStartRef.current = null
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)
      pinchStartRef.current = {
        dist: Math.max(1, dist),
        scale,
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
        origX: offset.x,
        origY: offset.y,
      }
    }
  }

  const handlePointerMove = (e: PointerEvent<HTMLImageElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    const pts = Array.from(pointersRef.current.values())
    if (pts.length === 2 && pinchStartRef.current) {
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)
      const ratio = dist / pinchStartRef.current.dist
      const nextScale = Math.min(4, Math.max(0.5, Number((pinchStartRef.current.scale * ratio).toFixed(2))))
      const midX = (pts[0].x + pts[1].x) / 2
      const midY = (pts[0].y + pts[1].y) / 2
      setScale(nextScale)
      setOffset({
        x: pinchStartRef.current.origX + (midX - pinchStartRef.current.midX),
        y: pinchStartRef.current.origY + (midY - pinchStartRef.current.midY),
      })
    } else if (pts.length === 1 && dragStartRef.current) {
      setOffset({
        x: dragStartRef.current.origX + (pts[0].x - dragStartRef.current.x),
        y: dragStartRef.current.origY + (pts[0].y - dragStartRef.current.y),
      })
    }
  }

  const handlePointerUp = (e: PointerEvent<HTMLImageElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    pointersRef.current.delete(e.pointerId)

    const pts = Array.from(pointersRef.current.values())
    if (pts.length === 1) {
      pinchStartRef.current = null
      dragStartRef.current = { x: pts[0].x, y: pts[0].y, origX: offset.x, origY: offset.y }
    } else {
      setDragging(false)
      dragStartRef.current = null
      pinchStartRef.current = null
    }
  }

  return createPortal(
    <div
      className="lightbox-backdrop"
      onClick={onClose}
      onWheel={(e) => {
        e.preventDefault()
        const delta = e.deltaY < 0 ? 0.18 : -0.18
        setScale((prev) => Math.min(4, Math.max(0.5, Number((prev + delta).toFixed(2)))))
      }}
      role="dialog"
      aria-modal="true"
      aria-label={alt}
    >
      <button type="button" className="lightbox-close" onClick={onClose} aria-label="关闭预览">
        ×
      </button>
      <img
        src={src}
        alt={alt}
        draggable={false}
        className={`lightbox-img${dragging ? ' dragging' : ''}`}
        style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})` }}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={(e) => {
          e.stopPropagation()
          if (scale === 1 && offset.x === 0 && offset.y === 0) {
            setScale(2)
          } else {
            resetTransform()
          }
        }}
      />
      <div className="lightbox-zoom-pill" onClick={(e) => e.stopPropagation()}>
        <span>{Math.round(scale * 100)}%</span>
        {(scale !== 1 || offset.x !== 0 || offset.y !== 0) && (
          <button type="button" className="lightbox-reset-btn" onClick={resetTransform}>
            重置
          </button>
        )}
      </div>
    </div>,
    document.body,
  )
}
