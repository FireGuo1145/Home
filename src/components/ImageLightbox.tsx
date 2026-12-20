import type PhotoSwipe from 'photoswipe'
import type { SlideData } from 'photoswipe'
import 'photoswipe/style.css'

export interface LightboxSlide {
  src: string
  alt?: string
  element?: HTMLImageElement | null
  width?: number
  height?: number
}

let activePswp: PhotoSwipe | null = null

function getInitialDimensions(slide: LightboxSlide): {
  width: number
  height: number
  needsMeasure: boolean
} {
  if (slide.width && slide.height) {
    return { width: slide.width, height: slide.height, needsMeasure: false }
  }
  const el = slide.element
  if (el && el.naturalWidth > 0 && el.naturalHeight > 0) {
    return { width: el.naturalWidth, height: el.naturalHeight, needsMeasure: false }
  }
  if (el) {
    const rect = el.getBoundingClientRect()
    if (rect.width > 20 && rect.height > 20) {
      const ratio = rect.width / rect.height
      return {
        width: Math.round(1200 * Math.min(2, Math.max(0.5, ratio))),
        height: 1200,
        needsMeasure: true,
      }
    }
  }
  return { width: 1600, height: 1000, needsMeasure: true }
}

function getFileNameFromSrc(src: string): string {
  try {
    const url = new URL(src, window.location.origin)
    const seg = url.pathname.split('/').pop()
    return seg && seg.includes('.') ? decodeURIComponent(seg) : 'image'
  } catch {
    return 'image'
  }
}

export async function openImageLightbox(slides: LightboxSlide[], startIndex = 0): Promise<void> {
  if (typeof window === 'undefined' || slides.length === 0) return

  if (activePswp) {
    activePswp.close()
    activePswp = null
  }

  const { default: PhotoSwipeClass } = await import('photoswipe')

  const needsMeasureIndices: number[] = []
  const dataSource: SlideData[] = slides.map((slide, i) => {
    const dims = getInitialDimensions(slide)
    if (dims.needsMeasure) needsMeasureIndices.push(i)
    return {
      src: slide.src,
      msrc: slide.src,
      alt: slide.alt || '',
      width: dims.width,
      height: dims.height,
      element: slide.element ?? undefined,
    }
  })

  const hasMultiple = dataSource.length > 1
  const safeIndex = Math.min(Math.max(0, startIndex), dataSource.length - 1)

  const pswp = new PhotoSwipeClass({
    dataSource,
    index: safeIndex,
    bgOpacity: 0.92,
    showHideAnimationType: 'zoom',
    showAnimationDuration: 280,
    hideAnimationDuration: 240,
    wheelToZoom: true,
    pinchToClose: true,
    closeOnVerticalDrag: true,
    allowPanToNext: true,
    loop: false,
    initialZoomLevel: 'fit',
    secondaryZoomLevel: 2,
    maxZoomLevel: 4,
    arrowPrev: hasMultiple,
    arrowNext: hasMultiple,
    counter: hasMultiple,
    closeTitle: '关闭预览 (Esc)',
    zoomTitle: '放大 / 还原',
    arrowPrevTitle: '上一张',
    arrowNextTitle: '下一张',
    paddingFn: (viewportSize) => {
      const isMobile = viewportSize.x <= 640
      return {
        top: isMobile ? 64 : 68,
        bottom: hasMultiple ? (isMobile ? 96 : 104) : isMobile ? 56 : 64,
        left: isMobile ? 10 : 48,
        right: isMobile ? 10 : 48,
      }
    },
  })

  pswp.on('uiRegister', () => {
    // 新标签页打开原图
    pswp.ui?.registerElement({
      name: 'original-link',
      ariaLabel: '在新标签页打开原图',
      title: '在新标签页打开原图',
      order: 7,
      isButton: true,
      tagName: 'a',
      appendTo: 'bar',
      html: '<svg aria-hidden="true" class="pswp__icn" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
      onInit: (el, instance) => {
        const anchor = el as HTMLAnchorElement
        anchor.target = '_blank'
        anchor.rel = 'noopener noreferrer'
        const sync = () => {
          const src = instance.currSlide?.data.src ?? ''
          anchor.href = src
        }
        instance.on('change', sync)
        sync()
      },
    })

    // 下载原图
    pswp.ui?.registerElement({
      name: 'download-button',
      ariaLabel: '下载原图',
      title: '下载原图',
      order: 8,
      isButton: true,
      tagName: 'a',
      appendTo: 'bar',
      html: '<svg aria-hidden="true" class="pswp__icn" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
      onInit: (el, instance) => {
        const anchor = el as HTMLAnchorElement
        const sync = () => {
          const src = instance.currSlide?.data.src ?? ''
          anchor.href = src
          anchor.download = getFileNameFromSrc(src)
        }
        instance.on('change', sync)
        sync()
      },
    })

    // 底部图片说明条
    pswp.ui?.registerElement({
      name: 'custom-caption',
      order: 9,
      isButton: false,
      appendTo: 'root',
      className: hasMultiple ? 'pswp-caption pswp-caption--with-thumbs' : 'pswp-caption',
      onInit: (el, instance) => {
        const sync = () => {
          const alt = (instance.currSlide?.data.alt ?? '').trim()
          if (alt) {
            el.textContent = alt
            el.classList.add('is-visible')
          } else {
            el.textContent = ''
            el.classList.remove('is-visible')
          }
        }
        instance.on('change', sync)
        sync()
      },
    })

    // 多图底部缩略图预览条
    if (hasMultiple) {
      pswp.ui?.registerElement({
        name: 'custom-thumbs',
        order: 10,
        isButton: false,
        appendTo: 'root',
        className: 'pswp-thumbs-bar',
        onInit: (el, instance) => {
          const track = document.createElement('div')
          track.className = 'pswp-thumbs-track'
          const buttons: HTMLButtonElement[] = []

          dataSource.forEach((item, idx) => {
            const btn = document.createElement('button')
            btn.type = 'button'
            btn.className = 'pswp-thumb-btn'
            btn.setAttribute('aria-label', `查看第 ${idx + 1} 张图片`)

            const img = document.createElement('img')
            img.src = item.src || ''
            img.alt = item.alt || ''
            img.loading = 'lazy'
            img.draggable = false

            btn.appendChild(img)
            btn.addEventListener('click', (e) => {
              e.stopPropagation()
              instance.goTo(idx)
            })
            track.appendChild(btn)
            buttons.push(btn)
          })

          el.appendChild(track)

          const syncActive = () => {
            const curr = instance.currIndex
            buttons.forEach((btn, idx) => {
              const active = idx === curr
              btn.classList.toggle('is-active', active)
              if (active) {
                btn.scrollIntoView({
                  behavior: 'smooth',
                  block: 'nearest',
                  inline: 'center',
                })
              }
            })
          }

          instance.on('change', syncActive)
          syncActive()
        },
      })
    }
  })

  pswp.on('destroy', () => {
    if (activePswp === pswp) {
      activePswp = null
    }
  })

  activePswp = pswp
  pswp.init()

  // 异步补测尚未加载完成的懒加载图片真实尺寸，避免拉伸变形
  for (const idx of needsMeasureIndices) {
    const slideData = dataSource[idx]
    if (!slideData?.src) continue
    const probe = new Image()
    probe.onload = () => {
      if (activePswp !== pswp) return
      if (probe.naturalWidth > 0 && probe.naturalHeight > 0) {
        slideData.width = probe.naturalWidth
        slideData.height = probe.naturalHeight
        pswp.refreshSlideContent(idx)
      }
    }
    probe.src = slideData.src
  }
}
