import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import {
  ActivityIcon,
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
import { MemorialDay } from '../components/MemorialDay.tsx'
import { ContextMenu } from '../components/ContextMenu.tsx'
import { getPostBySlug } from '../data/posts.ts'

const SITE_NAME = 'FireGuoの小窝'

function getDocumentTitle(pathname: string): string {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  if (clean === '/' || clean === '') return `${SITE_NAME} — 沧海桑田，人也是`
  if (clean === '/projects') return `项目 — ${SITE_NAME}`
  if (clean === '/sites') return `我的网站 — ${SITE_NAME}`
  if (clean === '/status') return `网站状态检测 — ${SITE_NAME}`
  if (clean === '/links') return `友情链接 — ${SITE_NAME}`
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
  return SITE_NAME
}

interface NavItem {
  label: string
  path: string
  icon: ReactNode
}

const navItems: NavItem[] = [
  { label: '概览', path: '/', icon: <HomeIcon /> },
  { label: '项目', path: '/projects', icon: <GlobeIcon /> },
  { label: '状态', path: '/status', icon: <ActivityIcon size={18} /> },
  { label: '友链', path: '/links', icon: <LinksIcon /> },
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
  const [theme, setTheme] = useState<ThemeMode>('light')
  const [themeReady, setThemeReady] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    const initial = getInitialTheme()
    setTheme(initial)
    setThemeReady(true)
  }, [])

  const pageKey = (() => {
    const p = location.pathname
    if (p === '/projects' || p === '/sites' || p === '/archives' || p.startsWith('/archives/page/')) {
      return 'projects-group'
    }
    if (p === '/tags' || p.startsWith('/tags/')) {
      return 'tags-group'
    }
    if (p === '/categories' || p.startsWith('/categories/')) {
      return 'categories-group'
    }
    return p
  })()

  useEffect(() => {
    document.title = getDocumentTitle(location.pathname)
  }, [location.pathname])

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pageKey])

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
  const [dragOffsetPx, setDragOffsetPx] = useState<number | null>(null)
  const [previewIndex, setPreviewIndex] = useState<number | null>(null)
  const dragPointerId = useRef<number | null>(null)

  const activeIndex = (() => {
    const p = location.pathname
    if (
      p.startsWith('/projects') ||
      p.startsWith('/sites') ||
      p.startsWith('/archives') ||
      p.startsWith('/tags') ||
      p.startsWith('/categories')
    ) {
      return 1
    }
    if (p.startsWith('/status')) return 2
    if (p.startsWith('/links')) return 3
    return 0
  })()

  const getIndexFromClientX = (clientX: number) => {
    const dock = dockRef.current
    if (!dock) return { index: activeIndex, offsetPx: 0 }
    const rect = dock.getBoundingClientRect()
    const innerWidth = rect.width - 12 // 6px padding each side
    const slotWidth = innerWidth / navItems.length
    const relX = clientX - rect.left - 6
    const clampedOffset = Math.max(0, Math.min(innerWidth - slotWidth, relX - slotWidth / 2))
    const index = Math.max(
      0,
      Math.min(navItems.length - 1, Math.floor(relX / slotWidth)),
    )
    return { index, offsetPx: clampedOffset }
  }

  const handleDockPointerDown = (e: PointerEvent<HTMLElement>) => {
    const dock = dockRef.current
    if (!dock) return
    dragPointerId.current = e.pointerId
    dock.setPointerCapture(e.pointerId)
    const { index, offsetPx } = getIndexFromClientX(e.clientX)
    setIsDragging(true)
    setDragOffsetPx(offsetPx)
    setPreviewIndex(index)
  }

  const handleDockPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (!isDragging || dragPointerId.current !== e.pointerId) return
    const { index, offsetPx } = getIndexFromClientX(e.clientX)
    setDragOffsetPx(offsetPx)
    setPreviewIndex(index)
  }

  const finishDockDrag = (e: PointerEvent<HTMLElement>, shouldNavigate: boolean) => {
    if (dragPointerId.current !== e.pointerId) return
    const dock = dockRef.current
    if (dock?.hasPointerCapture(e.pointerId)) {
      dock.releasePointerCapture(e.pointerId)
    }
    const targetIndex = previewIndex ?? activeIndex
    dragPointerId.current = null
    setIsDragging(false)
    setDragOffsetPx(null)
    setPreviewIndex(null)

    if (shouldNavigate && navItems[targetIndex] && targetIndex !== activeIndex) {
      navigate(navItems[targetIndex].path)
    }
  }

  const displayIndex = previewIndex ?? activeIndex
  const pillTransform =
    isDragging && dragOffsetPx !== null
      ? `translate3d(${dragOffsetPx}px, 0, 0) scale(1.03)`
      : `translate3d(${activeIndex * 100}%, 0, 0)`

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

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark'
      localStorage.setItem('theme', next)
      return next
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
            <img src="/logo.webp" alt="FireGuoの小窝" className="avatar-img" />
            <div>
              <div className="profile-name">FireGuoの小窝</div>
              <div className="profile-role">沧海桑田，人也是</div>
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
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="status-pill">
            <span className="status-dot" />
            <span>探索开源世界中</span>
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

      {/* 顶栏（桌面端与移动端通用，内置博客搜索） */}
      <header className="top-bar">
        <div className="top-bar-brand">
          <img
            src="/logo.webp"
            alt="FireGuoの小窝"
            className="avatar-img"
            style={{ width: 32, height: 32, borderRadius: 10 }}
          />
          <span style={{ fontWeight: 600, fontSize: 15 }}>FireGuoの小窝</span>
        </div>

        <button
          type="button"
          className="top-search-trigger"
          onClick={() => setSearchOpen(true)}
          aria-label="打开博客搜索"
        >
          <span className="top-search-icon" aria-hidden="true">
            <SearchIcon size={15} />
          </span>
          <span className="top-search-placeholder">搜索博客与仓库...</span>
          <kbd className="top-search-kbd">⌘K</kbd>
        </button>

        <button
          type="button"
          className="icon-btn top-bar-theme-btn"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
          title={theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
        >
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
      </header>

      {/* 主内容区 */}
      <main className="main-content">
        <div key={pageKey} className="page-container">
          <Outlet />
        </div>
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
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </div>
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <MemorialDay />
      <ContextMenu
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenSearch={() => setSearchOpen(true)}
      />
    </div>
  )
}
