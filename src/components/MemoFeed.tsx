import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react'
import { marked } from 'marked'
import { ArrowUpRightIcon } from './Icons.tsx'
import { openImageLightbox } from './ImageLightbox.tsx'
import { TwikooComments } from './TwikooComments.tsx'
import { useI18n } from '../i18n/index.tsx'

const MEMO_ORIGIN = 'https://memo.fireguo.com'
const MEMO_API_BASE = import.meta.env.DEV ? '/__memo-api' : MEMO_ORIGIN
const PAGE_SIZE = 10
const MEMO_CLAMP_HEIGHT = 220

interface MemoAttachment {
  name: string
  filename?: string
  externalLink?: string
  type?: string
  size?: string | number
}

interface MemoItem {
  name: string
  creator?: string
  content: string
  pinned?: boolean
  tags?: string[]
  attachments?: MemoAttachment[]
  createTime: string
  updateTime?: string
  displayTime?: string
}

interface MemosListResponse {
  memos?: MemoItem[]
  nextPageToken?: string
}

function getMemoId(name: string): string {
  return name.replace(/^memos\//, '')
}

function getAttachmentUrl(att: MemoAttachment): string {
  if (att.externalLink) return att.externalLink
  const encodedFile = att.filename ? `/${encodeURIComponent(att.filename)}` : ''
  return `${MEMO_ORIGIN}/file/${att.name}${encodedFile}`
}

function formatMemoTime(iso: string, lang: string): { label: string; full: string } {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return { label: iso, full: iso }

  const locale = lang === 'en' ? 'en-US' : lang === 'ja' ? 'ja-JP' : 'zh-CN'
  const full = date.toLocaleString(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })

  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diffSec < 60) {
    return {
      label: lang === 'en' ? 'just now' : lang === 'ja' ? 'たった今' : '刚刚',
      full,
    }
  }
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) {
    return {
      label:
        lang === 'en'
          ? `${diffMin}m ago`
          : lang === 'ja'
            ? `${diffMin}分前`
            : `${diffMin} 分钟前`,
      full,
    }
  }
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) {
    return {
      label:
        lang === 'en'
          ? `${diffHour}h ago`
          : lang === 'ja'
            ? `${diffHour}時間前`
            : `${diffHour} 小时前`,
      full,
    }
  }
  const diffDay = Math.floor(diffHour / 24)
  if (diffDay < 14) {
    return {
      label:
        lang === 'en'
          ? `${diffDay}d ago`
          : lang === 'ja'
            ? `${diffDay}日前`
            : `${diffDay} 天前`,
      full,
    }
  }
  return { label: full, full }
}

function renderMemoMarkdown(content: string): string {
  const html = marked.parse(content, {
    async: false,
    gfm: true,
    breaks: true,
  })
  return html.replace(/<a\s+href=/g, '<a target="_blank" rel="noreferrer" href=')
}

interface RenderedMemo {
  item: MemoItem
  html: string
}

function MemoCard({
  entry,
  index,
  lang,
  onOpenDetail,
}: {
  entry: RenderedMemo
  index: number
  lang: string
  onOpenDetail: (entry: RenderedMemo) => void
}) {
  const { t } = useI18n()
  const { item, html } = entry
  const contentRef = useRef<HTMLDivElement | null>(null)
  const [overflows, setOverflows] = useState(false)

  useLayoutEffect(() => {
    const el = contentRef.current
    if (!el) return
    const check = () => {
      setOverflows(el.scrollHeight > MEMO_CLAMP_HEIGHT + 8)
    }
    check()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [html])

  const timeInfo = formatMemoTime(item.displayTime || item.createTime, lang)
  const images = (item.attachments ?? []).filter((a) => a.type?.startsWith('image/'))
  const files = (item.attachments ?? []).filter((a) => !a.type?.startsWith('image/'))
  const permalink = `${MEMO_ORIGIN}/${item.name}`

  const handleCardClick = (e: ReactMouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null
    if (target?.closest('a, img')) return
    const selection = window.getSelection?.()?.toString()
    if (selection) return
    onOpenDetail(entry)
  }

  return (
    <article
      className={`card card-interactive memo-card memo-card-clickable reveal stagger-${Math.min((index % 4) + 1, 4)}`}
      onClick={handleCardClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpenDetail(entry)
        }
      }}
    >
      <div className="memo-card-header">
        <div className="memo-card-meta">
          <time
            className="memo-time"
            dateTime={item.displayTime || item.createTime}
            title={timeInfo.full}
          >
            {timeInfo.label}
          </time>
          {item.pinned && <span className="memo-pin-badge">{t('pinned')}</span>}
        </div>
        <a
          href={permalink}
          target="_blank"
          rel="noreferrer"
          className="memo-permalink"
          aria-label={t('originSite')}
          title={t('originSite')}
          onClick={(e) => e.stopPropagation()}
        >
          <ArrowUpRightIcon size={15} />
        </a>
      </div>

      <div className={`memo-content-wrap${overflows ? ' is-clamped' : ''}`}>
        <div
          ref={contentRef}
          className="memo-content markdown-body"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>

      {overflows && (
        <div className="memo-expand-row">
          <span className="memo-expand-hint">{t('memoExpand')}</span>
        </div>
      )}

      {images.length > 0 && (
        <div className={`memo-images count-${Math.min(images.length, 3)}`}>
          {images.map((img, iIdx) => {
            const src = getAttachmentUrl(img)
            const alt = img.filename || 'memo image'
            return (
              <img
                key={img.name || src}
                src={src}
                alt={alt}
                loading="lazy"
                className="memo-image"
                onClick={(e) => {
                  e.stopPropagation()
                  const clicked = e.currentTarget
                  void openImageLightbox(
                    images.map((att, idx2) => ({
                      src: getAttachmentUrl(att),
                      alt: att.filename || 'memo image',
                      element: idx2 === iIdx ? clicked : undefined,
                    })),
                    iIdx,
                  )
                }}
              />
            )
          })}
        </div>
      )}

      {files.length > 0 && (
        <div className="memo-files">
          {files.map((file) => (
            <a
              key={file.name}
              href={getAttachmentUrl(file)}
              target="_blank"
              rel="noreferrer"
              className="tag"
              onClick={(e) => e.stopPropagation()}
            >
              {file.filename || file.name}
            </a>
          ))}
        </div>
      )}

      {item.tags && item.tags.length > 0 && (
        <div className="memo-tags">
          {item.tags.map((tag) => (
            <span key={tag} className="tag">
              #{tag}
            </span>
          ))}
        </div>
      )}
    </article>
  )
}

function MemoDetailModal({
  entry,
  lang,
  onClose,
}: {
  entry: RenderedMemo
  lang: string
  onClose: () => void
}) {
  const { t } = useI18n()
  const { item, html } = entry
  const memoId = getMemoId(item.name)
  const timeInfo = formatMemoTime(item.displayTime || item.createTime, lang)
  const images = (item.attachments ?? []).filter((a) => a.type?.startsWith('image/'))
  const files = (item.attachments ?? []).filter((a) => !a.type?.startsWith('image/'))
  const permalink = `${MEMO_ORIGIN}/${item.name}`

  useEffect(() => {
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
  }, [onClose])

  return (
    <div
      className="memo-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t('memoDetailTitle')}
      onClick={onClose}
    >
      <div className="memo-modal" onClick={(e) => e.stopPropagation()}>
        <div className="memo-modal-header">
          <div className="memo-card-meta">
            <time
              className="memo-time"
              dateTime={item.displayTime || item.createTime}
              title={timeInfo.full}
            >
              {timeInfo.full}
            </time>
            {item.pinned && <span className="memo-pin-badge">{t('pinned')}</span>}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <a
              href={permalink}
              target="_blank"
              rel="noreferrer"
              className="memo-permalink"
              aria-label={t('originSite')}
              title={t('originSite')}
            >
              <ArrowUpRightIcon size={15} />
            </a>
            <button
              type="button"
              className="memo-modal-close"
              aria-label={t('memoClose')}
              onClick={onClose}
            >
              ✕
            </button>
          </div>
        </div>

        <div className="memo-modal-body">
          <div
            className="memo-content markdown-body"
            dangerouslySetInnerHTML={{ __html: html }}
          />

          {images.length > 0 && (
            <div className={`memo-images count-${Math.min(images.length, 3)}`}>
              {images.map((img, iIdx) => {
                const src = getAttachmentUrl(img)
                const alt = img.filename || 'memo image'
                return (
                  <img
                    key={img.name || src}
                    src={src}
                    alt={alt}
                    loading="lazy"
                    className="memo-image"
                    onClick={(e) => {
                      const clicked = e.currentTarget
                      void openImageLightbox(
                        images.map((att, idx2) => ({
                          src: getAttachmentUrl(att),
                          alt: att.filename || 'memo image',
                          element: idx2 === iIdx ? clicked : undefined,
                        })),
                        iIdx,
                      )
                    }}
                  />
                )
              })}
            </div>
          )}

          {files.length > 0 && (
            <div className="memo-files">
              {files.map((file) => (
                <a
                  key={file.name}
                  href={getAttachmentUrl(file)}
                  target="_blank"
                  rel="noreferrer"
                  className="tag"
                >
                  {file.filename || file.name}
                </a>
              ))}
            </div>
          )}

          {item.tags && item.tags.length > 0 && (
            <div className="memo-tags">
              {item.tags.map((tag) => (
                <span key={tag} className="tag">
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <div className="memo-modal-divider" />

          <div className="memo-modal-comments">
            <p className="eyebrow" style={{ marginBottom: 12 }}>
              COMMENTS
            </p>
            <TwikooComments path={`/memo/${memoId}`} immediate bare />
          </div>
        </div>
      </div>
    </div>
  )
}

export function MemoFeed() {
  const { lang, t } = useI18n()
  const [items, setItems] = useState<MemoItem[]>([])
  const [nextPageToken, setNextPageToken] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState(false)
  const [updatedAt, setUpdatedAt] = useState('')
  const [activeMemo, setActiveMemo] = useState<RenderedMemo | null>(null)
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const inFlightRef = useRef(false)

  const fetchPage = useCallback(async (pageToken: string, reset: boolean) => {
    if (inFlightRef.current) return
    inFlightRef.current = true
    if (reset) {
      setLoading(true)
      setError(false)
    } else {
      setLoadingMore(true)
    }

    try {
      const params = new URLSearchParams({ pageSize: String(PAGE_SIZE) })
      if (pageToken) params.set('pageToken', pageToken)
      const res = await fetch(`${MEMO_API_BASE}/api/memos?${params.toString()}`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = (await res.json()) as MemosListResponse
      const incoming = Array.isArray(data.memos) ? data.memos : []

      setItems((prev) => {
        if (reset) return incoming
        const seen = new Set(prev.map((m) => m.name))
        const merged = [...prev]
        for (const m of incoming) {
          if (!seen.has(m.name)) {
            seen.add(m.name)
            merged.push(m)
          }
        }
        return merged
      })
      setNextPageToken(data.nextPageToken ?? '')
      if (reset) {
        setUpdatedAt(new Date().toLocaleTimeString('zh-CN', { hour12: false }))
      }
    } catch {
      if (reset) setError(true)
    } finally {
      inFlightRef.current = false
      setLoading(false)
      setLoadingMore(false)
    }
  }, [])

  useEffect(() => {
    void fetchPage('', true)
  }, [fetchPage])

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || !nextPageToken || loading || loadingMore || error) return
    if (typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void fetchPage(nextPageToken, false)
        }
      },
      { rootMargin: '240px 0px' },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [nextPageToken, loading, loadingMore, error, fetchPage])

  const renderedItems = useMemo(
    () =>
      items.map((item) => ({
        item,
        html: renderMemoMarkdown(item.content || ''),
      })),
    [items],
  )

  return (
    <div className="memo-feed">
      <div className="memo-toolbar">
        <span className="card-text">
          {updatedAt ? t('updatedAt', { time: updatedAt }) : t('memoDesc')}
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: '7px 14px', fontSize: 13 }}
            onClick={() => void fetchPage('', true)}
            disabled={loading}
          >
            {loading ? t('refreshing') : t('refresh')}
          </button>
          <a
            href={MEMO_ORIGIN}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary"
            style={{ padding: '7px 14px', fontSize: 13 }}
          >
            <span>{t('originSite')}</span>
            <ArrowUpRightIcon size={14} />
          </a>
        </div>
      </div>

      {loading && items.length === 0 && (
        <section className="card reveal stagger-1">
          <p className="card-text">{t('memoLoading')}</p>
        </section>
      )}

      {error && items.length === 0 && (
        <section className="card reveal stagger-1">
          <h2 className="card-title">{t('memoErrorTitle')}</h2>
          <p className="card-text" style={{ marginBottom: 16 }}>
            {t('memoErrorDesc')}
          </p>
          <a href={MEMO_ORIGIN} target="_blank" rel="noreferrer" className="btn btn-primary">
            <span>{t('memoVisitOrigin')}</span>
            <ArrowUpRightIcon />
          </a>
        </section>
      )}

      {!loading && !error && items.length === 0 && (
        <section className="card reveal stagger-1">
          <p className="card-text">{t('memoEmpty')}</p>
        </section>
      )}

      {renderedItems.length > 0 && (
        <div className="memo-list">
          {renderedItems.map((entry, idx) => (
            <MemoCard
              key={entry.item.name}
              entry={entry}
              index={idx}
              lang={lang}
              onOpenDetail={setActiveMemo}
            />
          ))}
        </div>
      )}

      <div ref={sentinelRef} className="memo-footer">
        {loadingMore && <span className="card-text">{t('memoLoadingMore')}</span>}
        {!loadingMore && nextPageToken && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void fetchPage(nextPageToken, false)}
          >
            {t('memoLoadMore')}
          </button>
        )}
        {!loading && !loadingMore && !error && !nextPageToken && items.length > 0 && (
          <span className="memo-end-text">{t('memoNoMore')}</span>
        )}
      </div>

      {activeMemo && (
        <MemoDetailModal
          entry={activeMemo}
          lang={lang}
          onClose={() => setActiveMemo(null)}
        />
      )}
    </div>
  )
}
