import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { useI18n } from '../i18n/index.tsx'

declare global {
  interface Window {
    twikoo?: {
      init: (options: {
        envId: string
        el: string | HTMLElement
        path?: string
        lang?: string
      }) => Promise<void>
    }
  }
}

// 非腾讯云云开发部署用 twikoo.min.js（比 twikoo.all.min.js 小很多），按官方推荐顺序准备镜像
const TWIKOO_CDN_LIST = [
  'https://registry.npmmirror.com/twikoo/2.0.20/files/dist/twikoo.min.js',
  'https://s4.zstatic.net/npm/twikoo@2.0.20/dist/twikoo.min.js',
  'https://cdn.jsdelivr.net/npm/twikoo@2.0.20/dist/twikoo.min.js',
]

let twikooScriptPromise: Promise<void> | null = null

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = src
    script.async = true
    script.dataset.twikooSdk = 'true'
    script.addEventListener('load', () => resolve(), { once: true })
    script.addEventListener(
      'error',
      () => {
        script.remove()
        reject(new Error('Twikoo load failed'))
      },
      { once: true },
    )
    document.body.appendChild(script)
  })
}

async function loadTwikooScript(): Promise<void> {
  if (window.twikoo) return
  if (!twikooScriptPromise) {
    twikooScriptPromise = (async () => {
      let lastError: unknown = null
      for (const src of TWIKOO_CDN_LIST) {
        try {
          await loadScript(src)
          if (window.twikoo) return
          lastError = new Error('Twikoo global missing')
        } catch (error) {
          lastError = error
        }
      }
      throw lastError instanceof Error ? lastError : new Error('Twikoo load failed')
    })().catch((error) => {
      twikooScriptPromise = null
      throw error
    })
  }
  return twikooScriptPromise
}

const DEFAULT_TWIKOO_ENV_ID = 'https://comment.fireguo.com/'

interface TwikooCommentsProps {
  /** 评论所属路径，默认当前路由 pathname */
  path?: string
  /** 卡片标题，默认「评论」 */
  title?: string
  /** 卡片小标题，默认 COMMENTS */
  eyebrow?: string
  /** 弹窗内立即加载，不等待滚动进入视口 */
  immediate?: boolean
  /** 嵌入弹窗时去掉外层 card 容器 */
  bare?: boolean
}

export function TwikooComments({
  path,
  title,
  eyebrow,
  immediate = false,
  bare = false,
}: TwikooCommentsProps = {}) {
  const location = useLocation()
  const { t } = useI18n()
  const commentPath = path ?? location.pathname
  const sectionRef = useRef<HTMLElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [shouldLoad, setShouldLoad] = useState(immediate)
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const envId =
    (import.meta.env.VITE_TWIKOO_ENV_ID as string | undefined)?.trim() || DEFAULT_TWIKOO_ENV_ID

  useEffect(() => {
    setShouldLoad(immediate)
    setStatus('idle')
  }, [commentPath, immediate])

  useEffect(() => {
    if (shouldLoad || immediate || !sectionRef.current) return
    if (typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true)
          observer.disconnect()
        }
      },
      { rootMargin: '240px 0px' },
    )
    observer.observe(sectionRef.current)
    return () => observer.disconnect()
  }, [shouldLoad, commentPath])

  useEffect(() => {
    if (!shouldLoad || !envId || !containerRef.current) return
    let cancelled = false
    const el = containerRef.current
    el.innerHTML = ''
    setStatus('loading')

    void loadTwikooScript()
      .then(() => {
        if (cancelled || !window.twikoo || !containerRef.current) return
        return window.twikoo.init({
          envId,
          el: containerRef.current,
          path: commentPath,
          lang: 'zh-CN',
        })
      })
      .then(() => {
        if (!cancelled) setStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [shouldLoad, envId, commentPath])

  return (
    <section ref={sectionRef} className={bare ? 'twikoo-bare' : 'card reveal stagger-3'}>
      {!bare && (
        <>
          <p className="eyebrow" style={{ marginBottom: 4 }}>
            {eyebrow ?? 'COMMENTS'}
          </p>
          <h2 className="card-title" style={{ marginBottom: 16 }}>
            {title ?? t('commentsTitle')}
          </h2>
        </>
      )}

      {status === 'idle' && (
        <div className="heatmap-skeleton" style={{ marginTop: 0 }}>
          {t('commentsIdle')}
        </div>
      )}
      {status === 'loading' && (
        <div className="heatmap-skeleton" style={{ marginTop: 0 }}>
          {t('commentsLoading')}
        </div>
      )}
      {status === 'error' && (
        <div className="heatmap-skeleton" style={{ marginTop: 0 }}>
          {t('commentsError')}
        </div>
      )}
      <div
        ref={containerRef}
        className="twikoo-wrap"
        style={{ display: status === 'ready' ? 'block' : 'none' }}
      />
    </section>
  )
}
