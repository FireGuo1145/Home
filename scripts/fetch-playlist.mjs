import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const outPath = path.join(rootDir, 'public', 'data', 'playlist.json')

const PLAYLIST_ID = '7710718971'
const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Referer: 'https://music.163.com/',
}

function toHttps(url) {
  if (!url) return ''
  return String(url).replace(/^http:\/\//i, 'https://')
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 12000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { ...options, signal: controller.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

/** 主源：网易云官方 playlist/detail + v3/song/detail 分批拉取 */
async function fetchFromNeteaseOfficial() {
  const detail = await fetchJsonWithTimeout(
    `https://music.163.com/api/v6/playlist/detail?id=${PLAYLIST_ID}`,
    { headers: HEADERS },
  )
  const pl = detail?.playlist
  const trackIds = Array.isArray(pl?.trackIds) ? pl.trackIds.map((t) => t.id).filter(Boolean) : []
  if (detail?.code !== 200 || trackIds.length === 0) {
    throw new Error('Official playlist detail returned no trackIds')
  }

  const songMap = new Map()
  for (let i = 0; i < trackIds.length; i += 200) {
    const chunk = trackIds.slice(i, i + 200)
    const body = `c=${encodeURIComponent(JSON.stringify(chunk.map((id) => ({ id }))))}`
    const data = await fetchJsonWithTimeout('https://music.163.com/api/v3/song/detail', {
      method: 'POST',
      headers: { ...HEADERS, 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    })
    for (const song of data?.songs ?? []) {
      songMap.set(song.id, song)
    }
  }

  const tracks = []
  for (const id of trackIds) {
    const s = songMap.get(id)
    if (!s) continue
    tracks.push({
      id: String(s.id),
      name: s.name || '',
      artist: Array.isArray(s.ar) ? s.ar.map((a) => a.name).filter(Boolean).join(' / ') : '',
      album: s.al?.name || '',
      pic: toHttps(s.al?.picUrl || ''),
      durationMs: typeof s.dt === 'number' ? s.dt : 0,
    })
  }

  if (tracks.length === 0) throw new Error('Official song detail returned 0 tracks')

  return {
    id: PLAYLIST_ID,
    name: '我喜欢的音乐',
    cover: toHttps(pl.coverImgUrl || tracks[0]?.pic || ''),
    trackCount: tracks.length,
    source: 'netease-official',
    updatedAt: new Date().toISOString(),
    tracks,
  }
}

/** 备用源：公共 Meting API */
async function fetchFromMeting(name, url) {
  const list = await fetchJsonWithTimeout(url, { headers: { 'User-Agent': HEADERS['User-Agent'] } })
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error(`${name} returned empty list`)
  }
  const tracks = list.map((item, idx) => {
    const urlStr = String(item.url || '')
    const idMatch = urlStr.match(/[?&]id=(\d+)/)
    return {
      id: idMatch ? idMatch[1] : String(idx + 1),
      name: item.name || item.title || '',
      artist: item.artist || item.author || '',
      album: '',
      pic: toHttps(item.pic || ''),
      durationMs: 0,
    }
  })
  return {
    id: PLAYLIST_ID,
    name: '我喜欢的音乐',
    cover: tracks[0]?.pic || '',
    trackCount: tracks.length,
    source: name,
    updatedAt: new Date().toISOString(),
    tracks,
  }
}

async function main() {
  const sources = [
    { name: 'netease-official', fn: fetchFromNeteaseOfficial },
    {
      name: 'meting-imeto',
      fn: () =>
        fetchFromMeting(
          'meting-imeto',
          `https://api.i-meto.com/meting/api?server=netease&type=playlist&id=${PLAYLIST_ID}`,
        ),
    },
    {
      name: 'meting-injahow',
      fn: () =>
        fetchFromMeting(
          'meting-injahow',
          `https://api.injahow.cn/meting/?server=netease&type=playlist&id=${PLAYLIST_ID}`,
        ),
    },
  ]

  let result = null
  for (const src of sources) {
    try {
      result = await src.fn()
      console.log(
        `[fetch-playlist] Fetched ${result.trackCount} tracks from ${src.name} (${result.name})`,
      )
      break
    } catch (err) {
      console.warn(`[fetch-playlist] Source ${src.name} failed:`, err?.message || err)
    }
  }

  if (result) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true })
    fs.writeFileSync(outPath, `${JSON.stringify(result)}\n`, 'utf-8')
    return
  }

  if (fs.existsSync(outPath)) {
    console.warn('[fetch-playlist] All remote sources failed; keeping existing cached playlist.json')
    return
  }

  // Ensure build still succeeds even in completely offline first-run environments
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(
    outPath,
    `${JSON.stringify({
      id: PLAYLIST_ID,
      name: '我喜欢的音乐',
      cover: '',
      trackCount: 0,
      source: 'empty-fallback',
      updatedAt: new Date().toISOString(),
      tracks: [],
    })}\n`,
    'utf-8',
  )
  console.warn('[fetch-playlist] Wrote empty fallback playlist.json')
}

await main()
