import { useCallback, useEffect, useState } from 'react'
import { ArrowUpRightIcon } from '../components/Icons.tsx'
import { useI18n } from '../i18n/index.tsx'

interface Monitor {
  id: number
  name: string
  sendUrl?: number
  type?: string
}

interface MonitorGroup {
  id: number
  name: string
  monitorList: Monitor[]
}

interface MaintenanceItem {
  id: number
  title: string
  description?: string
  status?: string
}

interface IncidentItem {
  id: number
  title: string
  content?: string
  style?: string
}

interface StatusPageResponse {
  config: {
    title: string
    description?: string
  }
  incident?: IncidentItem | null
  maintenanceList?: MaintenanceItem[]
  publicGroupList: MonitorGroup[]
}

interface Heartbeat {
  status: 0 | 1 | 2 | 3 // 0=down, 1=up, 2=pending, 3=maintenance
  time: string
  msg?: string
  ping?: number | null
}

interface HeartbeatResponse {
  heartbeatList: Record<string, Heartbeat[]>
  uptimeList: Record<string, number>
}

const SLUG = 'fireguo'

async function fetchUptimeJson<T>(path: string): Promise<T> {
  const res = await fetch(`https://uptime.fireguo.com/api/status-page${path}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as T
}

function getStatusMeta(status?: number) {
  switch (status) {
    case 1:
      return { label: '正常', cls: 'up' }
    case 0:
      return { label: '离线', cls: 'down' }
    case 2:
      return { label: '检测中', cls: 'pending' }
    case 3:
      return { label: '维护中', cls: 'maint' }
    default:
      return { label: '未知', cls: 'pending' }
  }
}

interface StatusPageProps {
  embedded?: boolean
}

export function StatusPage({ embedded = false }: StatusPageProps = {}) {
  const { t } = useI18n()
  const [pageData, setPageData] = useState<StatusPageResponse | null>(null)
  const [hbData, setHbData] = useState<HeartbeatResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<string>('')

  const load = useCallback(async () => {
    setLoading(true)
    setError(false)
    try {
      const [page, heartbeat] = await Promise.all([
        fetchUptimeJson<StatusPageResponse>(`/${SLUG}`),
        fetchUptimeJson<HeartbeatResponse>(`/heartbeat/${SLUG}`),
      ])
      setPageData(page)
      setHbData(heartbeat)
      setUpdatedAt(new Date().toLocaleTimeString('zh-CN', { hour12: false }))
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const allMonitors = pageData?.publicGroupList.flatMap((g) => g.monitorList) ?? []
  const downCount = allMonitors.filter((m) => {
    const list = hbData?.heartbeatList?.[String(m.id)] ?? []
    const latest = list[list.length - 1]
    return latest && latest.status === 0
  }).length
  const maintCount = allMonitors.filter((m) => {
    const list = hbData?.heartbeatList?.[String(m.id)] ?? []
    const latest = list[list.length - 1]
    return latest && latest.status === 3
  }).length
  const activeMaintenances = (pageData?.maintenanceList ?? []).filter(
    (m) => m.status === 'under-maintenance' || m.status === 'scheduled',
  )
  const overallCls = downCount > 0 ? 'down' : maintCount > 0 || activeMaintenances.length > 0 ? 'maint' : 'up'
  const overallText =
    downCount > 0
      ? t('statusDownCount', { n: downCount })
      : maintCount > 0
        ? t('statusMaintCount', { n: maintCount })
        : activeMaintenances.length > 0
          ? t('statusMaintActive')
          : t('statusAllUp')

  return (
    <>
      {embedded ? (
        <div className="memo-toolbar">
          <span className="card-text">
            {updatedAt ? t('updatedAt', { time: updatedAt }) : t('statusTitle')}
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '7px 14px', fontSize: 13 }}
              onClick={() => void load()}
              disabled={loading}
            >
              {loading ? t('refreshing') : t('refresh')}
            </button>
            <a
              href="https://uptime.fireguo.com"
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
      ) : (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <p className="eyebrow">SERVICE STATUS</p>
            <h1 className="section-title">{t('statusTitle')}</h1>
            {updatedAt && <p className="section-desc">{t('updatedAt', { time: updatedAt })}</p>}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void load()}
              disabled={loading}
            >
              {loading ? t('refreshing') : t('refresh')}
            </button>
            <a
              href="https://uptime.fireguo.com"
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary"
            >
              <span>{t('originSite')}</span>
              <ArrowUpRightIcon />
            </a>
          </div>
        </div>
      )}

      {loading && !pageData && (
        <section className="card reveal stagger-1">
          <p className="card-text">正在向 Uptime Kuma 请求监测数据...</p>
        </section>
      )}

      {error && (
        <section className="card reveal stagger-1">
          <h2 className="card-title">暂时无法获取监测数据</h2>
          <p className="card-text" style={{ marginBottom: 16 }}>
            浏览器无法读取 Uptime Kuma 的 API 响应。可能是网络波动，也可能是上游未允许本站跨域访问（CORS）；可直接访问 Uptime Kuma 查看实时状态。
          </p>
          <a
            href="https://uptime.fireguo.com"
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary"
          >
            <span>直接访问 uptime.fireguo.com</span>
            <ArrowUpRightIcon />
          </a>
        </section>
      )}

      {pageData && hbData && (
        <>
          <section className="card reveal stagger-1" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span className={`status-indicator ${overallCls}`} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 16 }}>{overallText}</div>
                <div className="card-text">共监测 {allMonitors.length} 项服务</div>
              </div>
            </div>
          </section>

          {pageData.incident && (
            <section className="card reveal stagger-1" style={{ borderColor: 'rgba(245, 158, 11, 0.4)' }}>
              <p className="eyebrow" style={{ color: '#f59e0b' }}>
                INCIDENT · 公告
              </p>
              <h2 className="card-title">{pageData.incident.title}</h2>
              {pageData.incident.content && <p className="card-text">{pageData.incident.content}</p>}
            </section>
          )}

          {activeMaintenances.map((m) => (
            <section
              key={m.id}
              className="card reveal stagger-1"
              style={{ borderColor: 'rgba(59, 130, 246, 0.4)' }}
            >
              <p className="eyebrow" style={{ color: '#3b82f6' }}>
                MAINTENANCE · 维护通知
              </p>
              <h2 className="card-title">{m.title}</h2>
              {m.description && <p className="card-text">{m.description}</p>}
            </section>
          ))}

          {pageData.publicGroupList.map((group, gIdx) => (
            <section
              key={group.id}
              className={`card reveal stagger-${Math.min(gIdx + 2, 4)}`}
              style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
            >
              <p className="eyebrow" style={{ marginBottom: 0 }}>
                {group.name}
              </p>

              <div className="monitor-list">
                {group.monitorList.map((monitor) => {
                  const beats = hbData.heartbeatList[String(monitor.id)] ?? []
                  const recent = beats.slice(-30)
                  const latest = recent[recent.length - 1]
                  const meta = getStatusMeta(latest?.status)
                  const uptime24 = hbData.uptimeList[`${monitor.id}_24`]

                  return (
                    <div key={monitor.id} className="monitor-item">
                      <div className="monitor-top">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span className={`monitor-badge ${meta.cls}`}>{meta.label}</span>
                          <span className="monitor-name">{monitor.name}</span>
                        </div>
                        <div className="monitor-meta">
                          {latest?.ping != null && <span>{latest.ping} ms</span>}
                          {uptime24 !== undefined && (
                            <span>{(uptime24 * 100).toFixed(2)}%</span>
                          )}
                        </div>
                      </div>

                      <div className="heartbeat-bar" aria-label={`${monitor.name} 最近状态`}>
                        {recent.map((hb, idx) => {
                          const hbMeta = getStatusMeta(hb.status)
                          return (
                            <span
                              key={`${monitor.id}-${idx}`}
                              className={`heartbeat-tick ${hbMeta.cls}`}
                              title={`${hb.time} · ${hbMeta.label}${hb.ping != null ? ` (${hb.ping}ms)` : ''}`}
                            />
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          ))}
        </>
      )}
    </>
  )
}
