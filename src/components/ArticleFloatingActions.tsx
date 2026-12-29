import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n/index.tsx'
import { generateArticlePosterBlob } from '../utils/poster.ts'

export type ReadingLayout = 'compact' | 'comfortable' | 'wide'
export type ReadingFontSize = 'sm' | 'md' | 'lg'

export interface ReadingSettings {
  layout: ReadingLayout
  fontSize: ReadingFontSize
  showLineNumbers: boolean
  wordWrap: boolean
}

export interface TocHeading {
  id: string
  text: string
  level: number
}

export const DEFAULT_READING_SETTINGS: ReadingSettings = {
  layout: 'comfortable',
  fontSize: 'md',
  showLineNumbers: true,
  wordWrap: false,
}

const STORAGE_KEY = 'article_reading_settings_v1'

export function loadReadingSettings(): ReadingSettings {
  if (typeof window === 'undefined') return DEFAULT_READING_SETTINGS
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_READING_SETTINGS
    const parsed = JSON.parse(raw) as Partial<ReadingSettings>
    return {
      layout:
        parsed.layout === 'compact' || parsed.layout === 'comfortable' || parsed.layout === 'wide'
          ? parsed.layout
          : DEFAULT_READING_SETTINGS.layout,
      fontSize:
        parsed.fontSize === 'sm' || parsed.fontSize === 'md' || parsed.fontSize === 'lg'
          ? parsed.fontSize
          : DEFAULT_READING_SETTINGS.fontSize,
      showLineNumbers:
        typeof parsed.showLineNumbers === 'boolean'
          ? parsed.showLineNumbers
          : DEFAULT_READING_SETTINGS.showLineNumbers,
      wordWrap:
        typeof parsed.wordWrap === 'boolean' ? parsed.wordWrap : DEFAULT_READING_SETTINGS.wordWrap,
    }
  } catch {
    return DEFAULT_READING_SETTINGS
  }
}

export function saveReadingSettings(settings: ReadingSettings) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // ignore
  }
}

export interface SharePostInfo {
  slug: string
  title: string
  excerpt?: string
  date?: string
  categories?: string[]
  tags?: string[]
  cover?: string
}

interface ArticleFloatingActionsProps {
  post: SharePostInfo
  settings: ReadingSettings
  onChangeSettings: (next: ReadingSettings) => void
  headings: TocHeading[]
  activeHeadingId: string
  onScrollToComments: () => void
  onSelectHeading: (id: string) => void
  hasCollection?: boolean
  collectionOpen?: boolean
  onToggleCollection?: () => void
}

type OpenPanel = 'none' | 'settings' | 'toc' | 'share'
type ShareActionState = 'idle' | 'copy-link-done' | 'save-busy' | 'save-done' | 'copy-busy' | 'copy-done' | 'error'

export function ArticleFloatingActions({
  post,
  settings,
  onChangeSettings,
  headings,
  activeHeadingId,
  onScrollToComments,
  onSelectHeading,
  hasCollection = false,
  collectionOpen = false,
  onToggleCollection,
}: ArticleFloatingActionsProps) {
  const { t } = useI18n()
  const [openPanel, setOpenPanel] = useState<OpenPanel>('none')
  const [progress, setProgress] = useState(0)
  const [copiedPanel, setCopiedPanel] = useState(false)
  const [shareState, setShareState] = useState<ShareActionState>('idle')
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const copyTimerRef = useRef<number | null>(null)
  const shareTimerRef = useRef<number | null>(null)

  useEffect(() => {
    const updateProgress = () => {
      const doc = document.documentElement
      const scrollTop = window.scrollY || doc.scrollTop || 0
      const scrollable = Math.max(1, doc.scrollHeight - window.innerHeight)
      const ratio = Math.max(0, Math.min(1, scrollTop / scrollable))
      setProgress(ratio)
    }

    updateProgress()
    window.addEventListener('scroll', updateProgress, { passive: true })
    window.addEventListener('resize', updateProgress, { passive: true })
    return () => {
      window.removeEventListener('scroll', updateProgress)
      window.removeEventListener('resize', updateProgress)
    }
  }, [])

  useEffect(() => {
    if (openPanel === 'none') return

    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpenPanel('none')
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPanel('none')
    }

    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [openPanel])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
      if (shareTimerRef.current) window.clearTimeout(shareTimerRef.current)
    }
  }, [])

  const scheduleShareReset = (delay = 1800) => {
    if (shareTimerRef.current) window.clearTimeout(shareTimerRef.current)
    shareTimerRef.current = window.setTimeout(() => setShareState('idle'), delay)
  }

  const copyCurrentUrl = async (source: 'share' | 'panel') => {
    const url = window.location.href
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url)
      } else {
        const input = document.createElement('input')
        input.value = url
        document.body.appendChild(input)
        input.select()
        document.execCommand('copy')
        document.body.removeChild(input)
      }
      if (source === 'panel') {
        setCopiedPanel(true)
        if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
        copyTimerRef.current = window.setTimeout(() => setCopiedPanel(false), 1800)
      } else {
        setShareState('copy-link-done')
        scheduleShareReset()
      }
    } catch {
      // ignore
    }
  }

  const triggerDownloadBlob = (blob: Blob, filename: string) => {
    const objectUrl = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = objectUrl
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
  }

  const buildPoster = () =>
    generateArticlePosterBlob({
      slug: post.slug,
      title: post.title,
      excerpt: post.excerpt,
      date: post.date,
      categories: post.categories,
      tags: post.tags,
      cover: post.cover,
      url: window.location.href,
      siteName: t('siteName'),
      siteDesc: t('siteDesc'),
    })

  const handleSavePoster = async () => {
    if (shareState === 'save-busy' || shareState === 'copy-busy') return
    setShareState('save-busy')
    try {
      const blob = await buildPoster()
      triggerDownloadBlob(blob, `${post.slug || 'article'}-poster.png`)
      setShareState('save-done')
      scheduleShareReset()
    } catch {
      setShareState('error')
      scheduleShareReset()
    }
  }

  const handleCopyPoster = async () => {
    if (shareState === 'save-busy' || shareState === 'copy-busy') return
    setShareState('copy-busy')
    try {
      const blob = await buildPoster()
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        setShareState('copy-done')
        scheduleShareReset()
      } else {
        triggerDownloadBlob(blob, `${post.slug || 'article'}-poster.png`)
        setShareState('save-done')
        scheduleShareReset()
      }
    } catch {
      setShareState('error')
      scheduleShareReset()
    }
  }

  const handleBackToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const radius = 19
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - progress)
  const percent = Math.round(progress * 100)

  return (
    <div ref={wrapRef} className="article-fab-root">
      {openPanel === 'toc' && headings.length > 0 && (
        <div className="article-popover article-toc-popover" role="dialog" aria-label={t('fabToc')}>
          <p className="article-popover-label">{t('fabToc')}</p>
          <ul className="article-toc-list">
            {headings.map((h) => (
              <li key={h.id} className={`article-toc-item level-${h.level}`}>
                <button
                  type="button"
                  className={`article-toc-link${activeHeadingId === h.id ? ' active' : ''}`}
                  onClick={() => {
                    onSelectHeading(h.id)
                    setOpenPanel('none')
                  }}
                >
                  {h.text}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {openPanel === 'share' && (
        <div
          className="article-popover article-share-popover"
          role="dialog"
          aria-label={t('fabShare')}
        >
          <button
            type="button"
            className={`article-share-item${shareState === 'copy-link-done' ? ' is-done' : ''}`}
            onClick={() => void copyCurrentUrl('share')}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {shareState === 'copy-link-done' ? (
                <path d="M20 6 9 17l-5-5" />
              ) : (
                <>
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </>
              )}
            </svg>
            <span>
              {shareState === 'copy-link-done' ? t('fabCopied') : t('shareCopyLink')}
            </span>
          </button>

          <button
            type="button"
            className={`article-share-item${shareState === 'save-done' ? ' is-done' : ''}`}
            disabled={shareState === 'save-busy' || shareState === 'copy-busy'}
            onClick={() => void handleSavePoster()}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {shareState === 'save-done' ? (
                <path d="M20 6 9 17l-5-5" />
              ) : (
                <>
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </>
              )}
            </svg>
            <span>
              {shareState === 'save-busy'
                ? t('shareGenerating')
                : shareState === 'save-done'
                  ? t('sharePosterSaved')
                  : shareState === 'error'
                    ? t('sharePosterFailed')
                    : t('shareSavePoster')}
            </span>
          </button>

          <button
            type="button"
            className={`article-share-item${shareState === 'copy-done' ? ' is-done' : ''}`}
            disabled={shareState === 'save-busy' || shareState === 'copy-busy'}
            onClick={() => void handleCopyPoster()}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {shareState === 'copy-done' ? (
                <path d="M20 6 9 17l-5-5" />
              ) : (
                <>
                  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                </>
              )}
            </svg>
            <span>
              {shareState === 'copy-busy'
                ? t('shareGenerating')
                : shareState === 'copy-done'
                  ? t('sharePosterCopied')
                  : shareState === 'error'
                    ? t('sharePosterFailed')
                    : t('shareCopyPoster')}
            </span>
          </button>
        </div>
      )}

      {openPanel === 'settings' && (
        <div
          className="article-popover article-settings-popover"
          role="dialog"
          aria-label={t('fabSettings')}
        >
          <div className="article-setting-group">
            <p className="article-popover-label">{t('readingLayoutLabel')}</p>
            <div className="article-option-grid">
              {(
                [
                  { value: 'compact', label: t('layoutCompact'), sub: '720px' },
                  { value: 'comfortable', label: t('layoutComfortable'), sub: '880px' },
                  { value: 'wide', label: t('layoutWide'), sub: t('layoutWideSub') },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`article-option-card${settings.layout === opt.value ? ' active' : ''}`}
                  onClick={() => onChangeSettings({ ...settings, layout: opt.value })}
                >
                  <span className="article-option-title">{opt.label}</span>
                  <span className="article-option-sub">{opt.sub}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="article-setting-group">
            <p className="article-popover-label">{t('readingFontLabel')}</p>
            <div className="article-option-grid">
              {(
                [
                  { value: 'sm', label: t('fontSmall'), sub: '88%' },
                  { value: 'md', label: t('fontMedium'), sub: '100%' },
                  { value: 'lg', label: t('fontLarge'), sub: '118%' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`article-option-card${settings.fontSize === opt.value ? ' active' : ''}`}
                  onClick={() => onChangeSettings({ ...settings, fontSize: opt.value })}
                >
                  <span className="article-option-title">{opt.label}</span>
                  <span className="article-option-sub">{opt.sub}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="article-setting-group">
            <p className="article-popover-label">{t('readingCodeLabel')}</p>
            <div className="article-switch-row">
              <button
                type="button"
                role="switch"
                aria-checked={settings.showLineNumbers}
                className={`article-switch-item${settings.showLineNumbers ? ' on' : ''}`}
                onClick={() =>
                  onChangeSettings({ ...settings, showLineNumbers: !settings.showLineNumbers })
                }
              >
                <span className="article-switch-track" aria-hidden="true">
                  <span className="article-switch-thumb" />
                </span>
                <span className="article-switch-label">{t('codeLineNumbers')}</span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={settings.wordWrap}
                className={`article-switch-item${settings.wordWrap ? ' on' : ''}`}
                onClick={() => onChangeSettings({ ...settings, wordWrap: !settings.wordWrap })}
              >
                <span className="article-switch-track" aria-hidden="true">
                  <span className="article-switch-thumb" />
                </span>
                <span className="article-switch-label">{t('codeWordWrap')}</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            className={`article-copy-link-btn${copiedPanel ? ' copied' : ''}`}
            onClick={() => void copyCurrentUrl('panel')}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {copiedPanel ? (
                <path d="M20 6 9 17l-5-5" />
              ) : (
                <>
                  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                </>
              )}
            </svg>
            <span>{copiedPanel ? t('fabCopied') : t('fabCopyLink')}</span>
          </button>
        </div>
      )}

      <div className="article-fab-bar" role="toolbar" aria-label={t('fabToolbarAria')}>
        {hasCollection && onToggleCollection && (
          <button
            type="button"
            className={`article-fab-btn article-fab-mobile-only${collectionOpen ? ' is-active' : ''}`}
            data-tooltip={t('collectionChaptersBtn')}
            aria-label={t('collectionChaptersBtn')}
            aria-expanded={collectionOpen}
            onClick={() => {
              setOpenPanel('none')
              onToggleCollection()
            }}
          >
            <svg
              width="18"
              height="18"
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
          </button>
        )}

        {headings.length > 0 && (
          <button
            type="button"
            className={`article-fab-btn${openPanel === 'toc' ? ' is-active' : ''}`}
            data-tooltip={t('fabToc')}
            aria-label={t('fabToc')}
            aria-expanded={openPanel === 'toc'}
            onClick={() => setOpenPanel((p) => (p === 'toc' ? 'none' : 'toc'))}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="4" y1="12" x2="16" y2="12" />
              <line x1="4" y1="18" x2="18" y2="18" />
            </svg>
          </button>
        )}

        <button
          type="button"
          className="article-fab-btn"
          data-tooltip={t('fabComments')}
          aria-label={t('fabComments')}
          onClick={() => {
            setOpenPanel('none')
            onScrollToComments()
          }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
          </svg>
        </button>

        <button
          type="button"
          className={`article-fab-btn${openPanel === 'share' ? ' is-active' : ''}`}
          data-tooltip={t('fabShare')}
          aria-label={t('fabShare')}
          aria-expanded={openPanel === 'share'}
          onClick={() => setOpenPanel((p) => (p === 'share' ? 'none' : 'share'))}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
          </svg>
        </button>

        <button
          type="button"
          className={`article-fab-btn${openPanel === 'settings' ? ' is-active' : ''}`}
          data-tooltip={t('fabSettings')}
          aria-label={t('fabSettings')}
          aria-expanded={openPanel === 'settings'}
          onClick={() => setOpenPanel((p) => (p === 'settings' ? 'none' : 'settings'))}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="4" y1="6" x2="20" y2="6" />
            <circle cx="9" cy="6" r="2" fill="currentColor" />
            <line x1="4" y1="12" x2="20" y2="12" />
            <circle cx="15" cy="12" r="2" fill="currentColor" />
            <line x1="4" y1="18" x2="20" y2="18" />
            <circle cx="10" cy="18" r="2" fill="currentColor" />
          </svg>
        </button>

        <button
          type="button"
          className="article-fab-btn article-fab-top"
          data-tooltip={`${t('fabTop')} · ${percent}%`}
          aria-label={t('fabTop')}
          onClick={handleBackToTop}
        >
          <svg className="article-progress-ring" viewBox="0 0 44 44" aria-hidden="true">
            <circle className="article-progress-track" cx="22" cy="22" r={radius} />
            <circle
              className="article-progress-bar"
              cx="22"
              cy="22"
              r={radius}
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 19V5" />
            <path d="m5 12 7-7 7 7" />
          </svg>
        </button>
      </div>
    </div>
  )
}
