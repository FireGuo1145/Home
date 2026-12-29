import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import type { PostCollectionContext } from '../data/collections.ts'
import { useI18n } from '../i18n/index.tsx'

interface CollectionSwitcherProps {
  context: PostCollectionContext
  open: boolean
  onOpenChange: (open: boolean) => void
}

function BookChapterIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <line x1="8" y1="8" x2="16" y2="8" />
      <line x1="8" y1="12" x2="16" y2="12" />
      <line x1="8" y1="16" x2="13" y2="16" />
    </svg>
  )
}

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`collection-chevron${expanded ? ' expanded' : ''}`}
      aria-hidden="true"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  )
}

export function CollectionArticleBanner({
  context,
  onOpen,
}: {
  context: PostCollectionContext
  onOpen: () => void
}) {
  const { t } = useI18n()
  const { collection, currentPosition, total } = context

  return (
    <div className="collection-mobile-banner">
      <Link to={`/collections/${collection.slug}`} className="collection-mobile-banner-info">
        <span className="collection-mobile-banner-text">
          <span className="collection-mobile-banner-title">{collection.title}</span>
          <span className="collection-mobile-banner-meta">
            {t('collectionChapterProgress', { current: currentPosition, total })}
          </span>
        </span>
      </Link>
      <button type="button" className="collection-mobile-banner-btn" onClick={onOpen}>
        <BookChapterIcon size={14} />
        <span>{t('collectionChaptersBtn')}</span>
      </button>
    </div>
  )
}

export function CollectionDrawer({ context, open, onOpenChange }: CollectionSwitcherProps) {
  const { t } = useI18n()
  const { collection, currentItem, currentPosition, total } = context
  const desktopRootRef = useRef<HTMLDivElement | null>(null)
  const activeItemRef = useRef<HTMLAnchorElement | null>(null)

  const [expandedSections, setExpandedSections] = useState<Record<number, boolean>>(() => {
    const init: Record<number, boolean> = {}
    collection.sections.forEach((sec) => {
      init[sec.index] = sec.index === currentItem.sectionIndex || collection.sections.length === 1
    })
    return init
  })

  useEffect(() => {
    const next: Record<number, boolean> = {}
    collection.sections.forEach((sec) => {
      next[sec.index] = sec.index === currentItem.sectionIndex || collection.sections.length === 1
    })
    setExpandedSections(next)
  }, [collection, currentItem.sectionIndex])

  useEffect(() => {
    if (!open) return

    const onPointerDown = (e: PointerEvent) => {
      if (desktopRootRef.current && !desktopRootRef.current.contains(e.target as Node)) {
        // Mobile sheet backdrop handles its own click; ignore clicks inside mobile sheet
        const target = e.target as HTMLElement | null
        if (target?.closest('.collection-sheet-panel') || target?.closest('.article-fab-btn')) {
          return
        }
        onOpenChange(false)
      }
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onOpenChange])

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => {
      activeItemRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }, 60)
    return () => window.clearTimeout(timer)
  }, [open])

  const toggleSection = (secIdx: number) => {
    setExpandedSections((prev) => ({ ...prev, [secIdx]: !prev[secIdx] }))
  }

  const renderPanelContent = () => (
    <>
      <div className="collection-panel-header">
        <span className="collection-panel-title">{collection.title}</span>
        <span className="collection-panel-count">
          {currentPosition}/{total}
        </span>
      </div>

      <div className="collection-panel-body">
        {collection.sections.map((section) => {
          const isExpanded = Boolean(expandedSections[section.index])
          return (
            <div key={section.index} className="collection-section-card">
              <button
                type="button"
                className={`collection-section-header${isExpanded ? ' expanded' : ''}`}
                onClick={() => toggleSection(section.index)}
                aria-expanded={isExpanded}
              >
                <span className="collection-section-name">{section.title}</span>
                <span className="collection-section-meta">
                  <span>{t('collectionSectionCount', { n: section.items.length })}</span>
                  <ChevronIcon expanded={isExpanded} />
                </span>
              </button>

              {isExpanded && (
                <ul className="collection-chapter-list">
                  {section.items.map((item) => {
                    const isCurrent = item.post.slug === currentItem.post.slug
                    return (
                      <li key={item.post.slug}>
                        <Link
                          ref={isCurrent ? activeItemRef : undefined}
                          to={item.post.permalink}
                          className={`collection-chapter-item${isCurrent ? ' current' : ''}`}
                          onClick={() => onOpenChange(false)}
                        >
                          <span className="collection-chapter-num">{item.number}</span>
                          <span className="collection-chapter-title">{item.post.title}</span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )
        })}
      </div>

      <div className="collection-panel-footer">
        <Link
          to={`/collections/${collection.slug}`}
          className="collection-view-all-link"
          onClick={() => onOpenChange(false)}
        >
          <span>{t('collectionViewFull')}</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </>
  )

  return (
    <>
      {/* 桌面端：文章左下角悬浮胶囊 + 向上弹出目录卡片 */}
      <div ref={desktopRootRef} className="collection-fab-desktop">
        {open && (
          <div
            className="collection-popover-card"
            role="dialog"
            aria-label={collection.title}
          >
            {renderPanelContent()}
          </div>
        )}

        <button
          type="button"
          className={`collection-pill-btn${open ? ' is-active' : ''}`}
          aria-expanded={open}
          onClick={() => onOpenChange(!open)}
        >
          <BookChapterIcon size={16} />
          <span className="collection-pill-label">{t('collectionChaptersBtn')}</span>
          <span className="collection-pill-count">
            {currentPosition}/{total}
          </span>
        </button>
      </div>

      {/* 移动端：底部抽屉（Bottom Sheet） */}
      {open && (
        <div
          className="collection-sheet-backdrop"
          role="presentation"
          onClick={() => onOpenChange(false)}
        >
          <div
            className="collection-sheet-panel"
            role="dialog"
            aria-label={collection.title}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="collection-sheet-handle" aria-hidden="true" />
            {renderPanelContent()}
          </div>
        </div>
      )}
    </>
  )
}
