import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/index.tsx'

export function EntrySplash() {
  const { t } = useI18n()
  const [phase, setPhase] = useState<'visible' | 'leaving' | 'gone'>('visible')

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReduced) {
      setPhase('gone')
      return
    }

    const leaveTimer = window.setTimeout(() => setPhase('leaving'), 650)
    const doneTimer = window.setTimeout(() => setPhase('gone'), 1120)

    return () => {
      window.clearTimeout(leaveTimer)
      window.clearTimeout(doneTimer)
    }
  }, [])

  if (phase === 'gone') return null

  return (
    <div
      className={`entry-splash${phase === 'leaving' ? ' is-leaving' : ''}`}
      aria-hidden="true"
    >
      <div className="entry-splash-inner">
        <div className="entry-splash-avatar-wrap">
          <img src="/logo.webp" alt="" className="entry-splash-avatar" />
        </div>
        <div className="entry-splash-title">{t('siteName')}</div>
      </div>
    </div>
  )
}
