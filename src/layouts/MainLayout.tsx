import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { flushSync } from 'react-dom'
import { NavLink, useLocation, useNavigate, useOutlet } from 'react-router'
import {
  BlogIcon,
  GithubIcon,
  GlobeIcon,
  HomeIcon,
  LinksIcon,
  MailIcon,
  MoonIcon,
  SearchIcon,
  SunIcon,
  XIcon,
} from '../components/Icons.tsx'
import { SearchModal } from '../components/SearchModal.tsx'
import { ContextMenu } from '../components/ContextMenu.tsx'
import { CursorEffects } from '../components/CursorEffects.tsx'
import { NewYearFireworks } from '../components/NewYearFireworks.tsx'
import { EntrySplash } from '../components/EntrySplash.tsx'
import { getPostBySlug } from '../data/posts.ts'
import { getCollectionBySlug } from '../data/collections.ts'
import {
  hasPendingReturnTransition,
  hasPendingSharedTransition,
} from '../utils/titleTransition.ts'
import { LANG_LABELS, useI18n, type TranslationKey } from '../i18n/index.tsx'

const SITE_NAME = 'FireGuoの小窝'

function getDocumentTitle(pathname: string): string {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  if (clean === '/' || clean === '') return `${SITE_NAME} — 沧海桑田，人也是`
  if (clean === '/projects') return `项目 — ${SITE_NAME}`
  if (clean === '/sites') return `我的网站 — ${SITE_NAME}`
  if (clean === '/status') return `网站状态检测 — ${SITE_NAME}`
  if (clean === '/playlist') return `歌单 — ${SITE_NAME}`
  if (clean === '/links') return `朋友 — ${SITE_NAME}`
  if (clean === '/memo') return `空间 — ${SITE_NAME}`
  if (clean === '/collections') return `集合 — ${SITE_NAME}`
  if (clean.startsWith('/collections/')) {
    const slug = clean.slice('/collections/'.length)
    const col = getCollectionBySlug(slug)
    return col ? `${col.title} — 集合 — ${SITE_NAME}` : `集合未找到 — ${SITE_NAME}`
  }
  if (clean === '/archives' || clean.startsWith('/archives/page/')) {
    return `文章列表 — ${SITE_NAME}`
  }
  if (clean.startsWith('/archives/')) {
    const slug = clean.slice('/archives/'.length)
    const post = getPostBySlug(slug)
    return post ? `${post.title} — ${SITE_NAME}` : `文章未找到 — ${SITE_NAME}`
  }
  if (clean === '/tags') return `标签 — ${SITE_NAME}`
  if (clean.startsWith('/tags/')) {
    const tag = decodeURIComponent(clean.slice('/tags/'.length))
    return `#${tag} — 标签 — ${SITE_NAME}`
  }
  if (clean === '/categories') return `分类 — ${SITE_NAME}`
  if (clean.startsWith('/categories/')) {
    const cat = decodeURIComponent(clean.slice('/categories/'.length))
    return `${cat} — 分类 — ${SITE_NAME}`
  }
  return `404 — ${SITE_NAME}`
}

interface NavItem {
  labelKey: TranslationKey
  path: string
  icon: ReactNode
}

const navItems: NavItem[] = [
  { labelKey: 'navOverview', path: '/', icon: <HomeIcon /> },
  { labelKey: 'navArticles', path: '/archives', icon: <BlogIcon size={18} /> },
  { labelKey: 'navProjects', path: '/projects', icon: <GlobeIcon /> },
  { labelKey: 'navLinks', path: '/links', icon: <LinksIcon /> },
]

type ThemeMode = 'light' | 'dark'

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light'
  const saved = localStorage.getItem('theme')
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function MainLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const currentOutlet = useOutlet()
  const { lang, cycleLang, t } = useI18n()
  const [theme, setTheme] = useState<ThemeMode>('light')
  const [themeReady, setThemeReady] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const searchTriggerRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    const initial = getInitialTheme()
    setTheme(initial)
    setThemeReady(true)
  }, [])

  const pageKey = (() => {
    const p = location.pathname
    if (p === '/projects' || p === '/sites' || p === '/status' || p === '/playlist') {
      return 'projects-group'
    }
    if (
      p === '/archives' ||
      p.startsWith('/archives/page/') ||
      p === '/collections' ||
      p === '/memo'
    ) {
      return 'articles-group'
    }
    if (p === '/tags' || p.startsWith('/tags/')) {
      return 'tags-group'
    }
    if (p === '/categories' || p.startsWith('/categories/')) {
      return 'categories-group'
    }
    return p
  })()

  const [frozenPage, setFrozenPage] = useState<{
    key: string
    element: ReactNode
  } | null>(null)
  const exitTimerRef = useRef<number | null>(null)
  const committedPageRef = useRef<{ key: string; element: ReactNode }>({
    key: pageKey,
    element: currentOutlet,
  })

  useEffect(() => {
    const prev = committedPageRef.current

    if (exitTimerRef.current) {
      window.clearTimeout(exitTimerRef.current)
      exitTimerRef.current = null
    }

    // 同组页面或首次挂载：直接同步引用，不触发额外状态更新
    if (prev.key === pageKey) {
      committedPageRef.current = { key: pageKey, element: currentOutlet }
      return
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const isLeavingArticle = prev.key.startsWith('/archives/')
    if (reducedMotion || hasPendingSharedTransition() || isLeavingArticle) {
      committedPageRef.current = { key: pageKey, element: currentOutlet }
      setFrozenPage(null)
      if (!hasPendingReturnTransition()) {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
      }
      return
    }

    // 普通页面切换：冻结上一页播放 280ms 退场动画，结束后解冻展示当前新页
    setFrozenPage(prev)
    exitTimerRef.current = window.setTimeout(() => {
      exitTimerRef.current = null
      committedPageRef.current = { key: pageKey, element: currentOutlet }
      setFrozenPage(null)
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    }, 280)

    return () => {
      if (exitTimerRef.current) {
        window.clearTimeout(exitTimerRef.current)
        exitTimerRef.current = null
      }
    }
    // 仅在 pageKey 真正切换时运行，绝不依赖 currentOutlet 引用避免重渲染循环
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageKey])

  // 当未处于退场冻结态且 pageKey 没变时，记录最新 outlet 以便下次离开时冻结
  useEffect(() => {
    if (!frozenPage && committedPageRef.current.key === pageKey) {
      committedPageRef.current = { key: pageKey, element: currentOutlet }
    }
  })

  const renderedKey = frozenPage ? frozenPage.key : pageKey
  const renderedElement = frozenPage ? frozenPage.element : currentOutlet
  const isPageExiting = Boolean(frozenPage)

  useEffect(() => {
    document.title = getDocumentTitle(location.pathname)
  }, [location.pathname])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // 移动端底部 Dock 拖拽状态
  const dockRef = useRef<HTMLElement | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragPercent, setDragPercent] = useState<number | null>(null)
  const [previewIndex, setPreviewIndex] = useState<number | null>(null)
  const [pendingNav, setPendingNav] = useState<{ index: number; fromPath: string } | null>(null)
  const dragPointerId = useRef<number | null>(null)
  const pointerStartRef = useRef<{
    x: number
    index: number
    startedOnActive: boolean
    startPillPercent: number
  } | null>(null)
  const hasDraggedRef = useRef(false)

  const activeIndex = (() => {
    const p = location.pathname
    if (
      p.startsWith('/archives') ||
      p.startsWith('/collections') ||
      p.startsWith('/memo') ||
      p.startsWith('/tags') ||
      p.startsWith('/categories')
    ) {
      return 1
    }
    if (
      p.startsWith('/projects') ||
      p.startsWith('/sites') ||
      p.startsWith('/status') ||
      p.startsWith('/playlist')
    ) {
      return 2
    }
    if (p.startsWith('/links')) return 3
    return 0
  })()

  const settledIndex =
    pendingNav && pendingNav.fromPath === location.pathname ? pendingNav.index : activeIndex

  const maxPercent = (navItems.length - 1) * 100

  const getDockMetrics = (clientX: number) => {
    const dock = dockRef.current
    if (!dock) return { index: settledIndex, percent: settledIndex * 100, slotWidth: 1 }
    const rect = dock.getBoundingClientRect()
    const innerWidth = Math.max(1, rect.width - 12) // 6px padding each side
    const slotWidth = innerWidth / navItems.length
    const relX = clientX - rect.left - 6
    const rawPercent = ((relX - slotWidth / 2) / slotWidth) * 100
    const percent = Math.max(0, Math.min(maxPercent, rawPercent))
    const index = Math.max(0, Math.min(navItems.length - 1, Math.floor(relX / slotWidth)))
    return { index, percent, slotWidth }
  }

  const handleDockPointerDown = (e: PointerEvent<HTMLElement>) => {
    const dock = dockRef.current
    if (!dock) return
    dragPointerId.current = e.pointerId
    dock.setPointerCapture(e.pointerId)
    const { index } = getDockMetrics(e.clientX)
    pointerStartRef.current = {
      x: e.clientX,
      index,
      startedOnActive: index === settledIndex,
      startPillPercent: settledIndex * 100,
    }
    hasDraggedRef.current = false
  }

  const handleDockPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (dragPointerId.current !== e.pointerId || !pointerStartRef.current) return
    const deltaX = e.clientX - pointerStartRef.current.x
    if (!hasDraggedRef.current) {
      if (Math.abs(deltaX) < 6) return
      hasDraggedRef.current = true
      setIsDragging(true)
    }

    const { percent: directPercent, slotWidth } = getDockMetrics(e.clientX)
    const nextPercent = pointerStartRef.current.startedOnActive
      ? Math.max(
          0,
          Math.min(maxPercent, pointerStartRef.current.startPillPercent + (deltaX / slotWidth) * 100),
        )
      : directPercent
    const nextIndex = Math.max(
      0,
      Math.min(navItems.length - 1, Math.round(nextPercent / 100)),
    )
    setDragPercent(nextPercent)
    setPreviewIndex(nextIndex)
  }

  const finishDockDrag = (e: PointerEvent<HTMLElement>, shouldNavigate: boolean) => {
    if (dragPointerId.current !== e.pointerId) return
    const dock = dockRef.current
    if (dock?.hasPointerCapture(e.pointerId)) {
      dock.releasePointerCapture(e.pointerId)
    }
    const wasDragging = hasDraggedRef.current
    const fallbackIndex = pointerStartRef.current?.index ?? settledIndex
    const targetIndex = wasDragging
      ? (previewIndex ?? getDockMetrics(e.clientX).index)
      : (getDockMetrics(e.clientX).index ?? fallbackIndex)

    dragPointerId.current = null
    pointerStartRef.current = null
    hasDraggedRef.current = false
    setIsDragging(false)
    setDragPercent(null)
    setPreviewIndex(null)

    if (shouldNavigate && navItems[targetIndex] && targetIndex !== settledIndex) {
      setPendingNav({ index: targetIndex, fromPath: location.pathname })
      navigate(navItems[targetIndex].path)
    }
  }

  const displayIndex = isDragging && previewIndex !== null ? previewIndex : settledIndex
  const pillTransform =
    isDragging && dragPercent !== null
      ? `translate3d(${dragPercent}%, 0, 0) scale(1.03)`
      : `translate3d(${settledIndex * 100}%, 0, 0) scale(1)`

  useEffect(() => {
    if (!themeReady) return
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme, themeReady])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem('theme')) {
        setTheme(e.matches ? 'dark' : 'light')
      }
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  const toggleTheme = (e?: ReactMouseEvent<HTMLElement>) => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark'
    const applyTheme = () => {
      document.documentElement.setAttribute('data-theme', next)
      localStorage.setItem('theme', next)
      setTheme(next)
    }

    if (typeof document === 'undefined' || typeof window === 'undefined') {
      applyTheme()
      return
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => {
        ready: Promise<void>
        finished: Promise<void>
      }
    }

    if (!doc.startViewTransition || prefersReducedMotion) {
      applyTheme()
      return
    }

    let x = window.innerWidth / 2
    let y = window.innerHeight / 2
    if (e) {
      const rect = e.currentTarget?.getBoundingClientRect?.()
      if (rect && rect.width > 0 && rect.height > 0) {
        x = rect.left + rect.width / 2
        y = rect.top + rect.height / 2
      } else if (e.clientX || e.clientY) {
        x = e.clientX
        y = e.clientY
      }
    }

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )

    // 浅色 -> 深色：从按钮中心向外圆形扩散放开；深色 -> 浅色：从全屏向按钮中心圆形缩回
    const isShrinking = next === 'light'
    const root = document.documentElement
    root.style.setProperty('--theme-x', `${Math.round(x)}px`)
    root.style.setProperty('--theme-y', `${Math.round(y)}px`)
    root.style.setProperty('--theme-r', `${Math.ceil(endRadius)}px`)
    root.classList.remove('theme-transition-expand', 'theme-transition-shrink')
    root.classList.add(isShrinking ? 'theme-transition-shrink' : 'theme-transition-expand')

    const transition = doc.startViewTransition(() => {
      flushSync(applyTheme)
    })

    void transition.finished.finally(() => {
      root.classList.remove('theme-transition-expand', 'theme-transition-shrink')
    })
  }

  return (
    <div className="app-shell">
      <div className="ambient-bg" aria-hidden="true">
        <div className="ambient-orb ambient-orb-1" />
        <div className="ambient-orb ambient-orb-2" />
      </div>

      {/* 电脑端：固定侧边栏 */}
      <aside className="sidebar" aria-label="主导航">
        <div>
          <div className="sidebar-profile">
            <img src="/logo.webp" alt={t('siteName')} className="avatar-img" />
            <div>
              <div className="profile-name">{t('siteName')}</div>
              <div className="profile-role">{t('siteDesc')}</div>
            </div>
          </div>

          <nav className="sidebar-nav">
            {navItems.map((item, idx) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={`nav-link${activeIndex === idx ? ' active' : ''}`}
              >
                {item.icon}
                <span>{t(item.labelKey)}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="status-pill">
            <span className="status-dot" />
            <span>{t('statusPill')}</span>
          </div>
          <div className="social-row">
            <a
              className="icon-btn"
              href="https://github.com/FireGuo1145"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
              title="GitHub"
            >
              <GithubIcon />
            </a>
            <a
              className="icon-btn"
              href="mailto:fireguo@flweb.cn"
              aria-label="Email"
              title="fireguo@flweb.cn"
            >
              <MailIcon />
            </a>
            <a
              className="icon-btn"
              href="https://x.com/FireGuo114514"
              target="_blank"
              rel="noreferrer"
              aria-label="X"
              title="X (@FireGuo114514)"
            >
              <XIcon />
            </a>
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
              title={theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
          </div>
        </div>
      </aside>

      {/* 顶栏（桌面端与移动端通用，内置聚合搜索；语言/主题切换在下方） */}
      <header className="top-bar">
        <div className="top-bar-brand">
          <img
            src="/logo.webp"
            alt={t('siteName')}
            className="avatar-img"
            style={{ width: 32, height: 32, borderRadius: 10 }}
          />
          <span style={{ fontWeight: 600, fontSize: 15 }}>{t('siteName')}</span>
        </div>

        <button
          ref={searchTriggerRef}
          type="button"
          className="top-search-trigger"
          onClick={() => setSearchOpen(true)}
          aria-label={t('searchPlaceholder')}
        >
          <span className="top-search-icon" aria-hidden="true">
            <SearchIcon size={15} />
          </span>
          <span className="top-search-placeholder">{t('searchPlaceholder')}</span>
          <kbd className="top-search-kbd">⌘K</kbd>
        </button>
      </header>

      {/* 语言 / 主题切换：桌面端贴在顶栏右侧，移动端为浮动按钮 */}
      <div className="top-bar-actions">
        <button
          type="button"
          className="icon-btn"
          onClick={cycleLang}
          aria-label={t('switchLang')}
          title={`${t('switchLang')} (中 / EN / 日)`}
          style={{ fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-mono)' }}
        >
          {LANG_LABELS[lang]}
        </button>
        <button
          type="button"
          className="icon-btn top-bar-theme-btn"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? t('themeToLight') : t('themeToDark')}
          title={theme === 'dark' ? t('themeToLight') : t('themeToDark')}
        >
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
      </div>

      {/* 主内容区 */}
      <main className="main-content">
        <div
          key={renderedKey}
          className={`page-container${isPageExiting ? ' is-exiting' : ''}`}
        >
          {renderedElement}
        </div>

        <footer className="site-footer">
          <a
            href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans"
            target="_blank"
            rel="license noreferrer"
            className="site-license-link"
            aria-label="CC BY-NC-SA 4.0"
          >
            <span className="site-license-icons" aria-hidden="true">
              {/* CC */}
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M10.8 9.6a3 3 0 1 0 0 4.8" strokeLinecap="round" />
                <path d="M16.2 9.6a3 3 0 1 0 0 4.8" strokeLinecap="round" />
              </svg>
              {/* BY */}
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="8.2" r="1.7" fill="currentColor" stroke="none" />
                <path d="M9.5 17.5v-4.2c0-.9.7-1.6 1.6-1.6h1.8c.9 0 1.6.7 1.6 1.6v4.2" strokeLinecap="round" />
              </svg>
              {/* NC */}
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M14.3 9.3c-.5-.6-1.4-1-2.3-1-1.3 0-2.3.7-2.3 1.7 0 1 .9 1.5 2.3 1.8 1.5.3 2.4.8 2.4 1.9 0 1.1-1 1.8-2.4 1.8-1 0-2-.4-2.5-1.1" strokeLinecap="round" />
                <line x1="12" y1="6.8" x2="12" y2="17.2" strokeLinecap="round" />
                <line x1="5.5" y1="5.5" x2="18.5" y2="18.5" strokeLinecap="round" />
              </svg>
              {/* SA */}
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M9.4 9.5a4.2 4.2 0 1 1-.6 4.8" strokeLinecap="round" />
                <polyline points="7.5 10.2 9.4 9.5 10.2 7.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="site-license-text">CC BY-NC-SA 4.0</span>
          </a>
        </footer>
      </main>

      {/* 手机端：悬浮毛玻璃底部导航（支持点击与拖拽切换） */}
      <div className="mobile-dock-wrap">
        <nav
          ref={dockRef}
          className="mobile-dock"
          aria-label="底部导航"
          onPointerDown={handleDockPointerDown}
          onPointerMove={handleDockPointerMove}
          onPointerUp={(e) => finishDockDrag(e, true)}
          onPointerCancel={(e) => finishDockDrag(e, false)}
        >
          <div
            className={`dock-pill${isDragging ? ' dragging' : ''}`}
            style={{ transform: pillTransform }}
            aria-hidden="true"
          />
          {navItems.map((item, idx) => (
            <button
              key={item.path}
              type="button"
              className={`dock-item${displayIndex === idx ? ' active' : ''}`}
              aria-current={activeIndex === idx ? 'page' : undefined}
            >
              {item.icon}
              <span>{t(item.labelKey)}</span>
            </button>
          ))}
        </nav>
      </div>
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        triggerRef={searchTriggerRef}
      />
      <EntrySplash />
      <ContextMenu
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenSearch={() => setSearchOpen(true)}
      />
      <CursorEffects />
      <NewYearFireworks />
    </div>
  )
}
