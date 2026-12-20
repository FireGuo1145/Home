import Lightbox from 'yet-another-react-lightbox'
import Zoom from 'yet-another-react-lightbox/plugins/zoom'
import Counter from 'yet-another-react-lightbox/plugins/counter'
import 'yet-another-react-lightbox/styles.css'
import 'yet-another-react-lightbox/plugins/counter.css'

export interface LightboxSlide {
  src: string
  alt?: string
}

interface ImageLightboxProps {
  src?: string | null
  alt?: string
  slides?: LightboxSlide[]
  index?: number
  open?: boolean
  onClose: () => void
}

export function ImageLightbox({
  src = null,
  alt = '图片大图预览',
  slides,
  index = 0,
  open,
  onClose,
}: ImageLightboxProps) {
  const resolvedSlides: LightboxSlide[] =
    slides && slides.length > 0 ? slides : src ? [{ src, alt }] : []
  const isOpen = open ?? resolvedSlides.length > 0

  if (!isOpen || resolvedSlides.length === 0) return null

  const isSingle = resolvedSlides.length <= 1
  const safeIndex = Math.min(Math.max(0, index), resolvedSlides.length - 1)

  return (
    <Lightbox
      open={isOpen}
      close={onClose}
      index={safeIndex}
      slides={resolvedSlides}
      plugins={isSingle ? [Zoom] : [Zoom, Counter]}
      carousel={{
        finite: true,
        padding: '16px',
        imageFit: 'contain',
      }}
      controller={{
        closeOnBackdropClick: true,
        closeOnPullDown: true,
        closeOnPullUp: true,
      }}
      zoom={{
        maxZoomPixelRatio: 4,
        zoomInMultiplier: 2,
        doubleTapDelay: 300,
        doubleClickDelay: 300,
        doubleClickMaxStops: 2,
        keyboardMoveDistance: 50,
        wheelZoomDistanceFactor: 100,
        pinchZoomDistanceFactor: 100,
        scrollToZoom: true,
      }}
      animation={{
        fade: 220,
        swipe: 280,
        zoom: 240,
      }}
      counter={{
        container: {
          style: { top: 'max(12px, env(safe-area-inset-top))', bottom: 'unset' },
        },
      }}
      render={
        isSingle
          ? {
              buttonPrev: () => null,
              buttonNext: () => null,
            }
          : undefined
      }
      labels={{
        Close: '关闭预览',
        Previous: '上一张',
        Next: '下一张',
        'Zoom in': '放大',
        'Zoom out': '缩小',
      }}
    />
  )
}
