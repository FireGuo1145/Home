interface CapturedBox {
  left: number
  top: number
  width: number
  height: number
}

interface CapturedTitle extends CapturedBox {
  text: string
  fontSize: string
  fontWeight: string
  lineHeight: string
  letterSpacing: string
  color: string
  fontFamily: string
}

interface CapturedCover extends CapturedBox {
  src: string
  borderRadius: string
}

interface PendingSharedTransition {
  direction: 'to-detail' | 'to-list'
  slug: string
  title?: CapturedTitle
  cover?: CapturedCover
  capturedAt: number
}

let pendingTransition: PendingSharedTransition | null = null
let lastListScrollY: number | null = null
let returnTransitionGuardUntil = 0

export function hasPendingReturnTransition(): boolean {
  if (typeof window === 'undefined') return false
  if (Date.now() < returnTransitionGuardUntil) return true
  return Boolean(
    pendingTransition &&
      pendingTransition.direction === 'to-list' &&
      Date.now() - pendingTransition.capturedAt <= 2000,
  )
}

export function hasPendingSharedTransition(): boolean {
  if (typeof window === 'undefined') return false
  if (Date.now() < returnTransitionGuardUntil) return true
  return Boolean(pendingTransition && Date.now() - pendingTransition.capturedAt <= 2000)
}

function isReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function isRectVisible(rect: DOMRect): boolean {
  if (rect.width <= 0 || rect.height <= 0) return false
  return (
    rect.bottom > 0 &&
    rect.top < window.innerHeight &&
    rect.right > 0 &&
    rect.left < window.innerWidth
  )
}

function captureTitleBox(el: HTMLElement | null): CapturedTitle | undefined {
  if (!el) return undefined
  const rect = el.getBoundingClientRect()
  if (!isRectVisible(rect)) return undefined
  const style = window.getComputedStyle(el)
  return {
    text: el.textContent ?? '',
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
    fontSize: style.fontSize,
    fontWeight: style.fontWeight,
    lineHeight: style.lineHeight,
    letterSpacing: style.letterSpacing,
    color: style.color,
    fontFamily: style.fontFamily,
  }
}

function captureCoverBox(el: HTMLImageElement | null): CapturedCover | undefined {
  if (!el) return undefined
  const rect = el.getBoundingClientRect()
  if (!isRectVisible(rect)) return undefined
  const src = el.currentSrc || el.src
  if (!src) return undefined
  const style = window.getComputedStyle(el)
  return {
    src,
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
    borderRadius: style.borderRadius || '12px',
  }
}

/** 点击列表卡片进入文章详情前调用 */
export function captureTitleTransition(
  slug: string,
  titleEl: HTMLElement | null,
  coverEl?: HTMLImageElement | null,
) {
  if (typeof window === 'undefined' || isReducedMotion()) return
  lastListScrollY = window.scrollY
  const title = captureTitleBox(titleEl)
  const cover = captureCoverBox(coverEl ?? null)
  if (!title && !cover) return
  pendingTransition = {
    direction: 'to-detail',
    slug,
    title,
    cover,
    capturedAt: Date.now(),
  }
}

/** 离开文章详情页准备返回列表时调用 */
export function captureReturnTransition(
  slug: string,
  titleEl: HTMLElement | null,
  coverEl?: HTMLImageElement | null,
) {
  if (typeof window === 'undefined' || isReducedMotion()) return
  const title = captureTitleBox(titleEl)
  const cover = captureCoverBox(coverEl ?? null)
  if (!title && !cover) return
  pendingTransition = {
    direction: 'to-list',
    slug,
    title,
    cover,
    capturedAt: Date.now(),
  }
}

// 明显的前慢 -> 中快 -> 后慢非线性时间曲线 (easeInOutQuart)
const EASE_IN_OUT_EASING = 'cubic-bezier(0.76, 0, 0.24, 1)'

function parsePx(value: string, fallback = 16): number {
  const n = Number.parseFloat(value)
  return Number.isFinite(n) ? n : fallback
}

function nextTwoFrames(cb: () => void) {
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(cb)
  })
}

function animateSharedPair(
  from: PendingSharedTransition,
  targetTitleEl: HTMLElement | null,
  targetCoverEl: HTMLImageElement | null,
  duration: number,
): (() => void) | void {
  const revealTargets: Array<() => void> = []
  const removeGhosts: Array<() => void> = []
  const anims: Animation[] = []
  let finishedCount = 0
  let totalAnims = 0
  let settled = false

  const cleanupImmediate = () => {
    if (settled) return
    settled = true
    while (revealTargets.length > 0) revealTargets.pop()?.()
    while (removeGhosts.length > 0) removeGhosts.pop()?.()
  }

  const handoffSmoothly = () => {
    if (settled) return
    settled = true
    // 先在浮层背后亮出真实底层元素，等 2 帧 GPU 栅格化完成再无痕撤销浮层（0 闪烁交接）
    while (revealTargets.length > 0) revealTargets.pop()?.()
    if (pendingTransition === from) {
      pendingTransition = null
    }
    nextTwoFrames(() => {
      while (removeGhosts.length > 0) removeGhosts.pop()?.()
    })
  }

  const onOneFinish = () => {
    finishedCount += 1
    if (finishedCount >= totalAnims) {
      handoffSmoothly()
    }
  }

  // 1. Title flight — 纯 GPU transform 合成（0 Layout / 0 重排）
  if (from.title && targetTitleEl) {
    const toRect = targetTitleEl.getBoundingClientRect()
    if (toRect.width > 0 && toRect.height > 0) {
      const toStyle = window.getComputedStyle(targetTitleEl)
      const dx = from.title.left - toRect.left
      const dy = from.title.top - toRect.top
      const fromFs = parsePx(from.title.fontSize, 16)
      const toFs = parsePx(toStyle.fontSize, 28)
      const scale = Math.max(0.45, Math.min(2.2, fromFs / Math.max(1, toFs)))

      const ghost = document.createElement('div')
      ghost.textContent = targetTitleEl.textContent || from.title.text
      ghost.setAttribute('aria-hidden', 'true')
      Object.assign(ghost.style, {
        position: 'fixed',
        left: `${toRect.left}px`,
        top: `${toRect.top}px`,
        width: `${toRect.width}px`,
        margin: '0',
        padding: '0',
        pointerEvents: 'none',
        zIndex: '120',
        fontFamily: toStyle.fontFamily,
        fontWeight: toStyle.fontWeight,
        letterSpacing: toStyle.letterSpacing,
        color: toStyle.color,
        lineHeight: toStyle.lineHeight,
        fontSize: toStyle.fontSize,
        transformOrigin: 'top left',
        willChange: 'transform',
      })

      targetTitleEl.style.visibility = 'hidden'
      document.body.appendChild(ghost)
      revealTargets.push(() => {
        targetTitleEl.style.visibility = ''
      })
      removeGhosts.push(() => {
        ghost.remove()
      })

      const anim = ghost.animate(
        [
          {
            transform: `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`,
          },
          {
            transform: 'translate3d(0, 0, 0) scale(1)',
          },
        ],
        {
          duration,
          easing: EASE_IN_OUT_EASING,
          fill: 'forwards',
        },
      )
      totalAnims += 1
      anims.push(anim)
      anim.onfinish = onOneFinish
    }
  }

  // 2. Cover image flight — 纯 GPU transform + 阴影柔和落位（0 Layout）
  if (from.cover && targetCoverEl) {
    const toRect = targetCoverEl.getBoundingClientRect()
    if (toRect.width > 0 && toRect.height > 0) {
      const toStyle = window.getComputedStyle(targetCoverEl)
      const dx = from.cover.left - toRect.left
      const dy = from.cover.top - toRect.top
      const sx = from.cover.width / Math.max(1, toRect.width)
      const sy = from.cover.height / Math.max(1, toRect.height)

      const ghostImg = document.createElement('img')
      ghostImg.src = from.cover.src
      ghostImg.alt = ''
      ghostImg.setAttribute('aria-hidden', 'true')
      Object.assign(ghostImg.style, {
        position: 'fixed',
        left: `${toRect.left}px`,
        top: `${toRect.top}px`,
        width: `${toRect.width}px`,
        height: `${toRect.height}px`,
        objectFit: 'cover',
        borderRadius: toStyle.borderRadius || '16px',
        margin: '0',
        padding: '0',
        pointerEvents: 'none',
        zIndex: '119',
        transformOrigin: 'top left',
        willChange: 'transform, box-shadow',
      })

      targetCoverEl.style.visibility = 'hidden'
      document.body.appendChild(ghostImg)
      revealTargets.push(() => {
        targetCoverEl.style.visibility = ''
      })
      removeGhosts.push(() => {
        ghostImg.remove()
      })

      const anim = ghostImg.animate(
        [
          {
            transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`,
            boxShadow: '0 18px 42px rgba(9, 9, 11, 0.2)',
          },
          {
            transform: 'translate3d(0, 0, 0) scale(1, 1)',
            boxShadow: '0 2px 8px rgba(9, 9, 11, 0.04)',
          },
        ],
        {
          duration: duration + 40,
          easing: EASE_IN_OUT_EASING,
          fill: 'forwards',
        },
      )
      totalAnims += 1
      anims.push(anim)
      anim.onfinish = onOneFinish
    }
  }

  if (totalAnims === 0) {
    cleanupImmediate()
    if (pendingTransition === from) pendingTransition = null
    return
  }

  return () => {
    for (const a of anims) a.cancel()
    cleanupImmediate()
  }
}

/** 在文章详情页播放「列表 -> 详情」飞移 */
export function playDetailTransition(
  slug: string,
  targetTitleEl: HTMLElement | null,
  targetCoverEl: HTMLImageElement | null,
): (() => void) | void {
  if (typeof window === 'undefined' || !pendingTransition) return
  if (
    pendingTransition.direction !== 'to-detail' ||
    pendingTransition.slug !== slug ||
    Date.now() - pendingTransition.capturedAt > 2000
  ) {
    return
  }
  if (isReducedMotion()) {
    pendingTransition = null
    return
  }

  // Ensure page is scrolled to top and container has settled to final width before measuring
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  const pageContainer = targetTitleEl?.closest('.page-container') ?? null
  const articleEl = targetTitleEl?.closest('article') ?? null
  articleEl?.classList.add('title-transition-active')
  pageContainer?.classList.add('shared-stage-detail')

  const stop = animateSharedPair(pendingTransition, targetTitleEl, targetCoverEl, 560)
  if (!stop) {
    pageContainer?.classList.remove('shared-stage-detail')
    return
  }
  return () => {
    stop()
    pageContainer?.classList.remove('shared-stage-detail')
  }
}

/** 在文章列表/合集/标签页播放「详情 -> 列表」反向飞移 */
export function playReturnTransition(
  containerEl: HTMLElement | null,
  titleSelector = '.featured-post-title',
  coverSelector = '.post-list-thumb',
): (() => void) | void {
  if (typeof window === 'undefined' || !containerEl || !pendingTransition) return
  if (
    pendingTransition.direction !== 'to-list' ||
    Date.now() - pendingTransition.capturedAt > 2000
  ) {
    return
  }
  if (isReducedMotion()) {
    pendingTransition = null
    return
  }

  const targetItem = containerEl.querySelector<HTMLElement>(
    `[data-post-slug="${CSS.escape(pendingTransition.slug)}"]`,
  )
  if (!targetItem) return

  // Disable revealUp vertical offset on the list container so target coordinates are exact
  const pageContainer = targetItem.closest('.page-container') ?? null
  const sectionEl = targetItem.closest('section, .articles-feed')
  sectionEl?.classList.add('title-transition-active')
  pageContainer?.classList.add('shared-stage-list')

  // Guard MainLayout's scrollTo(0, 0) effect so it doesn't yank the page back to top mid-flight
  returnTransitionGuardUntil = Date.now() + 300

  // Restore previous list scroll position if available, then ensure target item is visible
  if (lastListScrollY !== null) {
    window.scrollTo({ top: lastListScrollY, left: 0, behavior: 'instant' })
  }
  const itemRect = targetItem.getBoundingClientRect()
  if (itemRect.top < 80 || itemRect.bottom > window.innerHeight - 80) {
    targetItem.scrollIntoView({ block: 'center', behavior: 'instant' })
  }

  const targetTitleEl = targetItem.querySelector<HTMLElement>(titleSelector)
  const targetCoverEl = targetItem.querySelector<HTMLImageElement>(coverSelector)

  const stop = animateSharedPair(pendingTransition, targetTitleEl, targetCoverEl, 520)
  if (!stop) {
    pageContainer?.classList.remove('shared-stage-list')
    return
  }
  return () => {
    stop()
    pageContainer?.classList.remove('shared-stage-list')
  }
}
