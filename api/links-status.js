import { friendLinks } from '../src/data/links.js'

async function checkUrl(url, timeoutMs = 5000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const headers = { 'User-Agent': 'FireGuo-Links-Checker/1.0' }

  try {
    let res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers,
    })
    if (res.status === 405 || res.status === 403 || res.status === 400) {
      res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers,
      })
    }
    return res.status >= 200 && res.status < 500 ? 'online' : 'offline'
  } catch {
    return 'offline'
  } finally {
    clearTimeout(timer)
  }
}

export default async function handler(req, res) {
  try {
    const entries = await Promise.all(
      friendLinks.map(async (link) => [link.url, await checkUrl(link.url)]),
    )
    const statuses = Object.fromEntries(entries)

    // Vercel Edge CDN 缓存 30 分钟，过期后 24 小时内后台静默刷新
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=86400')
    return res.status(200).json({
      statuses,
      checkedAt: new Date().toISOString(),
    })
  } catch {
    return res.status(502).json({ error: 'Failed to check friend links' })
  }
}
