import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { ArrowUpRightIcon, SearchIcon } from './Icons.tsx'
import { useI18n } from '../i18n/index.tsx'

interface PlaylistTrack {
  id: string
  name: string
  artist: string
  album: string
  pic: string
  durationMs: number
}

interface PlaylistData {
  id: string
  name: string
  cover: string
  trackCount: number
  source: string
  updatedAt: string
  tracks: PlaylistTrack[]
}

const PAGE_SIZE = 20

function withThumbParam(url: string, size: number): string {
  if (!url) return ''
  if (url.includes('music.126.net') && !url.includes('param=')) {
    const sep = url.includes('?') ? '&' : '?'
    return `${url}${sep}param=${size}y${size}`
  }
  return url
}

function formatDuration(ms: number): string {
  if (!ms || ms <= 0) return ''
  const totalSec = Math.floor(ms / 1000)
  const min = Math.floor(totalSec / 60)
  const sec = totalSec % 60
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

function buildPageRange(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const pages: Array<number | 'ellipsis'> = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  if (start > 2) pages.push('ellipsis')
  for (let p = start; p <= end; p++) pages.push(p)
  if (end < total - 1) pages.push('ellipsis')
  pages.push(total)
  return pages
}

export function PlaylistView() {
  const { t } = useI18n()
  const [searchParams, setSearchParams] = useSearchParams()
  const [data, setData] = useState<PlaylistData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [query, setQuery] = useState('')
  const listTopRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch('/data/playlist.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json() as Promise<PlaylistData>
      })
      .then((json) => {
        if (!cancelled) {
          setData(json)
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError(true)
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  const indexedTracks = useMemo(
    () => (data?.tracks ?? []).map((track, idx) => ({ track, order: idx + 1 })),
    [data],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return indexedTracks
    return indexedTracks.filter(
      ({ track }) =>
        track.name.toLowerCase().includes(q) ||
        track.artist.toLowerCase().includes(q) ||
        track.album.toLowerCase().includes(q),
    )
  }, [indexedTracks, query])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const rawPage = Number(searchParams.get('page') || 1)
  const safePage = Number.isFinite(rawPage)
    ? Math.max(1, Math.min(totalPages, Math.floor(rawPage)))
    : 1
  const prevPageRef = useRef(safePage)
  const slideDir =
    safePage > prevPageRef.current ? 'next' : safePage < prevPageRef.current ? 'prev' : 'none'

  useLayoutEffect(() => {
    prevPageRef.current = safePage
  }, [safePage])

  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const pageNumbers = buildPageRange(safePage, totalPages)

  const goToPage = (nextPage: number, scroll = true) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage))
    const next = new URLSearchParams(searchParams)
    if (clamped <= 1) {
      next.delete('page')
    } else {
      next.set('page', String(clamped))
    }
    setSearchParams(next)
    if (scroll) {
      listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  if (loading) {
    return (
      <section className="card reveal stagger-1">
        <p className="card-text">{t('playlistLoading')}</p>
      </section>
    )
  }

  if (error || !data || data.tracks.length === 0) {
    return (
      <section className="card reveal stagger-1">
        <h2 className="card-title">{t('playlistEmptyTitle')}</h2>
        <p className="card-text" style={{ marginBottom: 16 }}>
          {t('playlistEmptyDesc')}
        </p>
        <a
          href="https://music.163.com/#/playlist?id=7710718971"
          target="_blank"
          rel="noreferrer"
          className="btn btn-primary"
        >
          <span>{t('playlistOpenNetease')}</span>
          <ArrowUpRightIcon />
        </a>
      </section>
    )
  }

  const updatedDate = data.updatedAt ? data.updatedAt.slice(0, 10) : ''
  const originUrl = `https://music.163.com/#/playlist?id=${data.id}`

  return (
    <div className="playlist-wrap">
      <section className="card playlist-hero reveal stagger-1">
        <div className="playlist-hero-main">
          {data.cover && (
            <img
              src={withThumbParam(data.cover, 200)}
              alt={data.name}
              className="playlist-cover"
              loading="lazy"
              referrerPolicy="no-referrer"
            />
          )}
          <div className="playlist-hero-info">
            <p className="eyebrow" style={{ marginBottom: 4 }}>
              NETEASE CLOUD MUSIC
            </p>
            <h2 className="card-title" style={{ marginBottom: 6 }}>
              {t('playlistTitle')}
            </h2>
            <p className="card-text">
              {t('playlistCountSummary', { n: data.trackCount })}
              {updatedDate ? ` · ${t('playlistSyncedAt', { date: updatedDate })}` : ''}
            </p>
          </div>
          <a
            href={originUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary playlist-origin-btn"
          >
            <span>{t('playlistOpenNetease')}</span>
            <ArrowUpRightIcon size={14} />
          </a>
        </div>

        <div className="playlist-search-box">
          <SearchIcon size={15} />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              if (safePage !== 1) goToPage(1, false)
            }}
            placeholder={t('playlistSearchPlaceholder')}
            aria-label={t('playlistSearchPlaceholder')}
            className="playlist-search-input"
          />
          {query && (
            <span className="playlist-search-count">
              {t('playlistMatchedCount', { n: filtered.length })}
            </span>
          )}
        </div>
      </section>

      <section ref={listTopRef} className="card playlist-list-card reveal stagger-2">
        {pageItems.length === 0 ? (
          <p className="card-text" style={{ textAlign: 'center', padding: '18px 0' }}>
            {t('playlistNoMatch')}
          </p>
        ) : (
          <div
            key={`${safePage}-${query}`}
            className={`playlist-list${slideDir !== 'none' ? ` page-slide-${slideDir}` : ''}`}
          >
            {pageItems.map(({ track, order }) => {
              const duration = formatDuration(track.durationMs)
              const sub = [track.artist, track.album].filter(Boolean).join(' · ')
              return (
                <a
                  key={`${track.id}-${order}`}
                  href={`https://music.163.com/#/song?id=${track.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="playlist-track-item"
                >
                  <span className="playlist-track-index">
                    {String(order).padStart(3, '0')}
                  </span>
                  {track.pic ? (
                    <img
                      src={withThumbParam(track.pic, 96)}
                      alt={track.name}
                      className="playlist-track-pic"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="playlist-track-pic playlist-track-pic-fallback" aria-hidden="true">
                      ♪
                    </span>
                  )}
                  <div className="playlist-track-body">
                    <span className="playlist-track-name">{track.name}</span>
                    {sub && <span className="playlist-track-sub">{sub}</span>}
                  </div>
                  <div className="playlist-track-right">
                    {duration && <span className="playlist-track-duration">{duration}</span>}
                    <span className="arrow-nudge">
                      <ArrowUpRightIcon size={14} />
                    </span>
                  </div>
                </a>
              )
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="pagination-bar">
            <button
              type="button"
              className="pagination-btn"
              disabled={safePage <= 1}
              onClick={() => goToPage(safePage - 1)}
            >
              {t('prevPage')}
            </button>

            <div className="pagination-pages">
              {pageNumbers.map((item, idx) =>
                item === 'ellipsis' ? (
                  <span key={`e-${idx}`} className="playlist-ellipsis">
                    …
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    className={`pagination-num${safePage === item ? ' active' : ''}`}
                    aria-current={safePage === item ? 'page' : undefined}
                    onClick={() => goToPage(item)}
                  >
                    {item}
                  </button>
                ),
              )}
            </div>

            <button
              type="button"
              className="pagination-btn"
              disabled={safePage >= totalPages}
              onClick={() => goToPage(safePage + 1)}
            >
              {t('nextPage')}
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
