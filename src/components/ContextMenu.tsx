import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'
import { useI18n } from '../i18n/index.tsx'

interface ContextMenuProps {
  theme: 'light' | 'dark'
  onToggleTheme: (e?: ReactMouseEvent<HTMLElement>) => void
  onOpenSearch: () => void
}

interface MenuState {
  open: boolean
  x: number
  y: number
  selectedText: string
  linkHref: string | null
  imageSrc: string | null
  editableEl: HTMLInputElement | HTMLTextAreaElement | null
}

export function ContextMenu({ theme, onToggleTheme, onOpenSearch }: ContextMenuProps) {
  const navigate = useNavigate()
  const { t } = useI18n()
  const menuRef = useRef<HTMLDivElement | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [f12Toast, setF12Toast] = useState(false)
  const f12TimerRef = useRef<number | null>(null)
  const [menu, setMenu] = useState<MenuState>({
    open: false,
    x: 0,
    y: 0,
    selectedText: '',
    linkHref: null,
    imageSrc: null,
    editableEl: null,
  })

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 1600)
  }

  const closeMenu = () => setMenu((prev) => (prev.open ? { ...prev, open: false } : prev))

  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      // Shift + 右键保留浏览器原生菜单
      if (e.shiftKey) return
      e.preventDefault()

      const target = e.target as HTMLElement | null
      const isEditable =
        target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
      const editableEl = isEditable ? target : null

      let selectedText = window.getSelection()?.toString().trim() ?? ''
      if (editableEl && editableEl.selectionStart !== null && editableEl.selectionEnd !== null) {
        selectedText = editableEl.value.slice(editableEl.selectionStart, editableEl.selectionEnd)
      }

      const anchor = target?.closest('a') as HTMLAnchorElement | null
      const img = target?.closest('img') as HTMLImageElement | null
      const linkHref = anchor?.href || null
      const imageSrc = img?.currentSrc || img?.src || null

      const menuW = 220
      const menuH = 340
      const x = Math.min(e.clientX, window.innerWidth - menuW - 12)
      const y = Math.min(e.clientY, window.innerHeight - menuH - 12)

      setMenu({
        open: true,
        x: Math.max(12, x),
        y: Math.max(12, y),
        selectedText,
        linkHref,
        imageSrc,
        editableEl,
      })
    }

    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        closeMenu()
      }
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu()
      if (!import.meta.env.DEV && e.key === 'F12') {
        e.preventDefault()
        setF12Toast(true)
        if (f12TimerRef.current) window.clearTimeout(f12TimerRef.current)
        f12TimerRef.current = window.setTimeout(() => setF12Toast(false), 2200)
      }
    }

    window.addEventListener('contextmenu', onContextMenu)
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('scroll', closeMenu, true)
    window.addEventListener('resize', closeMenu)
    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.removeEventListener('contextmenu', onContextMenu)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('scroll', closeMenu, true)
      window.removeEventListener('resize', closeMenu)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const copyText = (text: string, label: string) => {
    closeMenu()
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(text).then(() => showToast(label))
    }
  }

  const replaceInputSelection = (
    el: HTMLInputElement | HTMLTextAreaElement,
    insertText: string,
  ) => {
    el.focus()
    const start = el.selectionStart ?? el.value.length
    const end = el.selectionEnd ?? el.value.length
    const nextValue = el.value.slice(0, start) + insertText + el.value.slice(end)
    const proto =
      el instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
    if (setter) {
      setter.call(el, nextValue)
    } else {
      el.value = nextValue
    }
    const cursor = start + insertText.length
    el.setSelectionRange(cursor, cursor)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }

  const handleCut = () => {
    const el = menu.editableEl
    const text = menu.selectedText
    closeMenu()
    if (!el || !text) return
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(text).then(() => {
        replaceInputSelection(el, '')
        showToast('已剪切')
      })
    }
  }

  const handlePaste = () => {
    const el = menu.editableEl
    closeMenu()
    if (!el || !navigator.clipboard?.readText) {
      showToast('请使用 Ctrl+V 粘贴')
      return
    }
    void navigator.clipboard
      .readText()
      .then((clip) => {
        if (clip) replaceInputSelection(el, clip)
      })
      .catch(() => showToast('无剪贴板读取权限，请用 Ctrl+V'))
  }

  const handleSelectAll = () => {
    const el = menu.editableEl
    closeMenu()
    if (el) {
      el.focus()
      el.select()
    }
  }

  const handleDownloadImage = (src: string) => {
    closeMenu()
    const a = document.createElement('a')
    a.href = src
    a.download = src.split('/').pop()?.split('?')[0] || 'image'
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    document.body.appendChild(a)
    a.click()
    a.remove()
    showToast('已开始下载图片')
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <>
      {menu.open && (
        <div
          ref={menuRef}
          className="ctx-menu"
          style={{ left: menu.x, top: menu.y }}
          role="menu"
          aria-label="快捷右键菜单"
        >
          {/* 编辑框专属菜单 */}
          {menu.editableEl && (
            <>
              {menu.selectedText && (
                <>
                  <button type="button" className="ctx-item" role="menuitem" onClick={handleCut}>
                    <span>{t('ctxCut')}</span>
                    <kbd>⌘X</kbd>
                  </button>
                  <button
                    type="button"
                    className="ctx-item"
                    role="menuitem"
                    onClick={() => copyText(menu.selectedText, t('ctxCopy'))}
                  >
                    <span>{t('ctxCopy')}</span>
                    <kbd>⌘C</kbd>
                  </button>
                </>
              )}
              <button type="button" className="ctx-item" role="menuitem" onClick={handlePaste}>
                <span>{t('ctxPaste')}</span>
                <kbd>⌘V</kbd>
              </button>
              <button type="button" className="ctx-item" role="menuitem" onClick={handleSelectAll}>
                <span>{t('ctxSelectAll')}</span>
                <kbd>⌘A</kbd>
              </button>
              <div className="ctx-divider" />
            </>
          )}

          {/* 普通选中文本 */}
          {!menu.editableEl && menu.selectedText && (
            <>
              <button
                type="button"
                className="ctx-item"
                role="menuitem"
                onClick={() => copyText(menu.selectedText, t('ctxCopySelected'))}
              >
                <span>{t('ctxCopySelected')}</span>
                <kbd>⌘C</kbd>
              </button>
              <div className="ctx-divider" />
            </>
          )}

          {/* 图片专属菜单 */}
          {menu.imageSrc && (
            <>
              <button
                type="button"
                className="ctx-item"
                role="menuitem"
                onClick={() => {
                  const src = menu.imageSrc!
                  closeMenu()
                  window.open(src, '_blank', 'noopener,noreferrer')
                }}
              >
                <span>{t('ctxViewImage')}</span>
                <span>↗</span>
              </button>
              <button
                type="button"
                className="ctx-item"
                role="menuitem"
                onClick={() => copyText(menu.imageSrc!, t('ctxCopyImage'))}
              >
                <span>{t('ctxCopyImage')}</span>
              </button>
              <button
                type="button"
                className="ctx-item"
                role="menuitem"
                onClick={() => handleDownloadImage(menu.imageSrc!)}
              >
                <span>{t('ctxSaveImage')}</span>
                <span>↓</span>
              </button>
              <div className="ctx-divider" />
            </>
          )}

          {/* 链接专属菜单 */}
          {menu.linkHref && (
            <>
              <button
                type="button"
                className="ctx-item"
                role="menuitem"
                onClick={() => {
                  const href = menu.linkHref!
                  closeMenu()
                  window.open(href, '_blank', 'noopener,noreferrer')
                }}
              >
                <span>{t('ctxOpenNewTab')}</span>
                <span>↗</span>
              </button>
              <button
                type="button"
                className="ctx-item"
                role="menuitem"
                onClick={() => copyText(menu.linkHref!, t('ctxCopyLink'))}
              >
                <span>{t('ctxCopyLink')}</span>
              </button>
              <div className="ctx-divider" />
            </>
          )}

          <div className="ctx-row-group">
            <button
              type="button"
              className="ctx-mini-btn"
              title="后退"
              onClick={() => {
                closeMenu()
                navigate(-1)
              }}
            >
              ←
            </button>
            <button
              type="button"
              className="ctx-mini-btn"
              title="前进"
              onClick={() => {
                closeMenu()
                navigate(1)
              }}
            >
              →
            </button>
            <button
              type="button"
              className="ctx-mini-btn"
              title="刷新"
              onClick={() => {
                closeMenu()
                window.location.reload()
              }}
            >
              ↻
            </button>
            <button
              type="button"
              className="ctx-mini-btn"
              title="回到顶部"
              onClick={() => {
                closeMenu()
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            >
              ↑
            </button>
          </div>

          <div className="ctx-divider" />

          <button
            type="button"
            className="ctx-item"
            role="menuitem"
            onClick={() => {
              closeMenu()
              onOpenSearch()
            }}
          >
            <span>{t('ctxSearch')}</span>
            <kbd>⌘K</kbd>
          </button>

          <button
            type="button"
            className="ctx-item"
            role="menuitem"
            onClick={() => copyText(window.location.href, t('ctxCopyPageUrl'))}
          >
            <span>{t('ctxCopyPageUrl')}</span>
          </button>

          <button
            type="button"
            className="ctx-item"
            role="menuitem"
            onClick={(e) => {
              closeMenu()
              onToggleTheme(e)
            }}
          >
            <span>{theme === 'dark' ? t('themeToLight') : t('themeToDark')}</span>
            <span>{theme === 'dark' ? '☀' : '☾'}</span>
          </button>

          <div className="ctx-footer-tip">{t('ctxNativeTip')}</div>
        </div>
      )}

      {toast && <div className="ctx-toast">{toast}</div>}
      {f12Toast && <div className="f12-toast">嘿，你在干什么喵！</div>}
    </>,
    document.body,
  )
}
