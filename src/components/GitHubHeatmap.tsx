import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { readCache, writeCache } from '../utils/cache.ts'

const HEATMAP_TTL_MS = 60 * 60 * 1000 // 1 小时缓存

interface ContributionDay {
  date: string
  count: number
  level: 0 | 1 | 2 | 3 | 4
}

interface ContributionResponse {
  total: Record<string, number>
  contributions: ContributionDay[]
}

interface GitHubHeatmapProps {
  username: string
}

export function GitHubHeatmap({ username }: GitHubHeatmapProps) {
  const [days, setDays] = useState<ContributionDay[]>([])
  const [total, setTotal] = useState<number | null>(null)
  const [displayTotal, setDisplayTotal] = useState<number>(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [hovered, setHovered] = useState<ContributionDay | null>(null)

  useEffect(() => {
    if (total === null) return
    if (typeof window === 'undefined') {
      setDisplayTotal(total)
      return
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || total <= 0) {
      setDisplayTotal(total)
      return
    }

    const duration = 1050
    const startTime = performance.now()
    let rafId = 0

    const tick = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(1, elapsed / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplayTotal(Math.round(total * eased))
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    setDisplayTotal(0)
    rafId = window.requestAnimationFrame(tick)
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [total])

  useEffect(() => {
    const cacheKey = `gh_heatmap_${username}_v1`
    const fresh = readCache<ContributionResponse>(cacheKey, HEATMAP_TTL_MS)
    if (fresh) {
      setDays(fresh.contributions ?? [])
      setTotal(fresh.total?.lastYear ?? null)
      setLoading(false)
      return
    }

    const controller = new AbortController()
    setLoading(true)
    setError(false)

    fetch(`https://github-contributions-api.jogruber.de/v4/${username}?y=last`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch')
        return res.json() as Promise<ContributionResponse>
      })
      .then((data) => {
        writeCache(cacheKey, data)
        setDays(data.contributions ?? [])
        setTotal(data.total?.lastYear ?? null)
        setLoading(false)
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        const stale = readCache<ContributionResponse>(cacheKey, HEATMAP_TTL_MS, true)
        if (stale) {
          setDays(stale.contributions ?? [])
          setTotal(stale.total?.lastYear ?? null)
          setLoading(false)
          return
        }
        setError(true)
        setLoading(false)
      })

    return () => controller.abort()
  }, [username])

  const weeks = useMemo(() => {
    const result: ContributionDay[][] = []
    for (let i = 0; i < days.length; i += 7) {
      result.push(days.slice(i, i + 7))
    }
    return result
  }, [days])

  if (loading) {
    return <div className="heatmap-skeleton">正在加载 GitHub 贡献数据...</div>
  }

  if (error || weeks.length === 0) {
    return (
      <div className="heatmap-skeleton">
        暂时无法获取贡献数据，可前往{' '}
        <a
          href={`https://github.com/${username}`}
          target="_blank"
          rel="noreferrer"
          style={{ textDecoration: 'underline' }}
        >
          GitHub
        </a>{' '}
        查看。
      </div>
    )
  }

  return (
    <div className="heatmap-container">
      <div className="heatmap-header">
        <span className="heatmap-summary">
          {hovered ? (
            <>
              <strong>{hovered.count}</strong> 次提交 · {hovered.date}
            </>
          ) : total !== null ? (
            <>
              近一年共 <strong className="heatmap-total-num">{displayTotal}</strong> 次提交（悬停方块查看每日数量）
            </>
          ) : (
            '悬停方块查看每日提交数量'
          )}
        </span>

        <div className="heatmap-legend" aria-hidden="true">
          <span>少</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span key={lvl} className={`heatmap-cell level-${lvl}`} />
          ))}
          <span>多</span>
        </div>
      </div>

      <div className="heatmap-wrap" onMouseLeave={() => setHovered(null)}>
        <div className="heatmap-grid" role="grid" aria-label={`${username} GitHub 贡献热力图`}>
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="heatmap-week" role="row">
              {week.map((day, dIdx) => (
                <button
                  key={day.date}
                  type="button"
                  className={`heatmap-cell heatmap-cell-animated level-${day.level}`}
                  style={
                    {
                      '--cell-delay': `${wIdx * 16 + dIdx * 6}ms`,
                    } as CSSProperties
                  }
                  aria-label={`${day.date}: ${day.count} 次提交`}
                  title={`${day.date}: ${day.count} 次提交`}
                  onMouseEnter={() => setHovered(day)}
                  onFocus={() => setHovered(day)}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
