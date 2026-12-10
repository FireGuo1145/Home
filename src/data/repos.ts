export interface GitHubRepoItem {
  fullName: string
  name: string
  description: string
  language?: string
  stars?: number
  updatedAt?: string
  url: string
  featured?: boolean
}

export const INITIAL_FEATURED_REPOS: GitHubRepoItem[] = [
  {
    fullName: 'veloce-ailab/veloce',
    name: 'veloce',
    description: 'Veloce AI Lab 核心项目仓库。',
    url: 'https://github.com/veloce-ailab/veloce',
    featured: true,
  },
  {
    fullName: 'veloce-ailab/veloce-lab',
    name: 'veloce-lab',
    description: 'Veloce AI Lab 实验与工具仓库。',
    url: 'https://github.com/veloce-ailab/veloce-lab',
    featured: true,
  },
  {
    fullName: 'yumerijs/yumeri',
    name: 'yumeri',
    description: 'YumeriJS 开源框架项目。',
    url: 'https://github.com/yumerijs/yumeri',
    featured: true,
  },
]

const CACHE_TTL_MS = 8 * 60 * 1000 // 8 分钟本地缓存
const FEATURED_CACHE_KEY = 'gh_featured_repos_v1'
const OTHER_CACHE_KEY = 'gh_other_repos_v1'

interface CacheEnvelope<T> {
  ts: number
  data: T
}

function readCache<T>(key: string, allowStale = false): T | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CacheEnvelope<T>
    if (!allowStale && Date.now() - parsed.ts > CACHE_TTL_MS) return null
    return parsed.data
  } catch {
    return null
  }
}

function writeCache<T>(key: string, data: T) {
  try {
    const payload: CacheEnvelope<T> = { ts: Date.now(), data }
    localStorage.setItem(key, JSON.stringify(payload))
  } catch {
    // ignore storage quota errors
  }
}

let cachedFeatured: GitHubRepoItem[] | null = null
let cachedOther: GitHubRepoItem[] | null = null
let serverlessPromise: Promise<{ featured: GitHubRepoItem[]; other: GitHubRepoItem[] } | null> | null =
  null

async function fetchFromServerless(): Promise<{
  featured: GitHubRepoItem[]
  other: GitHubRepoItem[]
} | null> {
  if (!serverlessPromise) {
    serverlessPromise = fetch('/api/github-repos')
      .then(async (res) => {
        if (!res.ok) return null
        const ct = res.headers.get('content-type') || ''
        if (!ct.includes('application/json')) return null
        const data = (await res.json()) as {
          featured?: GitHubRepoItem[]
          other?: GitHubRepoItem[]
        }
        if (!Array.isArray(data.featured) || !Array.isArray(data.other)) return null
        return { featured: data.featured, other: data.other }
      })
      .catch(() => null)
  }
  return serverlessPromise
}

export async function fetchFeaturedRepos(): Promise<GitHubRepoItem[]> {
  if (cachedFeatured) return cachedFeatured

  const fresh = readCache<GitHubRepoItem[]>(FEATURED_CACHE_KEY)
  if (fresh) {
    cachedFeatured = fresh
    return fresh
  }

  const fromApi = await fetchFromServerless()
  if (fromApi) {
    cachedFeatured = fromApi.featured
    cachedOther = fromApi.other
    writeCache(FEATURED_CACHE_KEY, fromApi.featured)
    if (fromApi.other.length > 0) writeCache(OTHER_CACHE_KEY, fromApi.other)
    return fromApi.featured
  }

  let anyUpdated = false
  const results = await Promise.allSettled(
    INITIAL_FEATURED_REPOS.map(async (repo) => {
      const res = await fetch(`https://api.github.com/repos/${repo.fullName}`)
      if (!res.ok) return repo
      anyUpdated = true
      const data = (await res.json()) as {
        description?: string | null
        language?: string | null
        stargazers_count?: number
        updated_at?: string
      }
      return {
        ...repo,
        description: data.description || repo.description,
        language: data.language || undefined,
        stars: typeof data.stargazers_count === 'number' ? data.stargazers_count : undefined,
        updatedAt: data.updated_at,
      }
    }),
  )

  if (!anyUpdated) {
    const stale = readCache<GitHubRepoItem[]>(FEATURED_CACHE_KEY, true)
    if (stale) {
      cachedFeatured = stale
      return stale
    }
    return INITIAL_FEATURED_REPOS
  }

  cachedFeatured = results.map((r, i) =>
    r.status === 'fulfilled' ? r.value : INITIAL_FEATURED_REPOS[i],
  )
  writeCache(FEATURED_CACHE_KEY, cachedFeatured)
  return cachedFeatured
}

export async function fetchUserOtherRepos(username = 'FireGuo1145'): Promise<GitHubRepoItem[]> {
  if (cachedOther) return cachedOther

  const fresh = readCache<GitHubRepoItem[]>(OTHER_CACHE_KEY)
  if (fresh) {
    cachedOther = fresh
    return fresh
  }

  const fromApi = await fetchFromServerless()
  if (fromApi && fromApi.other.length > 0) {
    cachedFeatured = fromApi.featured
    cachedOther = fromApi.other
    writeCache(FEATURED_CACHE_KEY, fromApi.featured)
    writeCache(OTHER_CACHE_KEY, fromApi.other)
    return fromApi.other
  }

  try {
    const res = await fetch(
      `https://api.github.com/users/${username}/repos?sort=updated&per_page=100`,
    )
    if (!res.ok) {
      throw new Error(res.status === 403 ? 'RATE_LIMIT' : `HTTP ${res.status}`)
    }
    const data = (await res.json()) as Array<{
      full_name: string
      name: string
      description?: string | null
      language?: string | null
      stargazers_count?: number
      updated_at?: string
      html_url: string
      fork?: boolean
    }>

    const featuredSet = new Set(INITIAL_FEATURED_REPOS.map((r) => r.fullName.toLowerCase()))

    cachedOther = data
      .filter((r) => !featuredSet.has(r.full_name.toLowerCase()))
      .map((r) => ({
        fullName: r.full_name,
        name: r.name,
        description: r.description || (r.fork ? 'Forked GitHub 仓库' : 'GitHub 开源仓库'),
        language: r.language || undefined,
        stars: typeof r.stargazers_count === 'number' ? r.stargazers_count : undefined,
        updatedAt: r.updated_at,
        url: r.html_url,
      }))

    writeCache(OTHER_CACHE_KEY, cachedOther)
    return cachedOther
  } catch (err) {
    const stale = readCache<GitHubRepoItem[]>(OTHER_CACHE_KEY, true)
    if (stale) {
      cachedOther = stale
      return stale
    }
    throw err
  }
}
