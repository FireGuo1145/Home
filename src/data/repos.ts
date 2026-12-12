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

const CACHE_TTL_MS = 8 * 60 * 1000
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
    localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }))
  } catch {
    // Ignore storage quota errors.
  }
}

let cachedFeatured: GitHubRepoItem[] | null = null
let cachedOther: GitHubRepoItem[] | null = null

export async function fetchFeaturedRepos(): Promise<GitHubRepoItem[]> {
  if (cachedFeatured) return cachedFeatured

  const fresh = readCache<GitHubRepoItem[]>(FEATURED_CACHE_KEY)
  if (fresh) {
    cachedFeatured = fresh
    return fresh
  }

  const results = await Promise.allSettled(
    INITIAL_FEATURED_REPOS.map(async (repo) => {
      const res = await fetch(`https://api.github.com/repos/${repo.fullName}`, {
        headers: { Accept: 'application/vnd.github+json' },
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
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

  cachedFeatured = results.map((result, index) =>
    result.status === 'fulfilled' ? result.value : INITIAL_FEATURED_REPOS[index],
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

  try {
    const res = await fetch(
      `https://api.github.com/users/${username}/repos?sort=updated&per_page=100`,
      { headers: { Accept: 'application/vnd.github+json' } },
    )
    if (!res.ok) throw new Error(res.status === 403 ? 'RATE_LIMIT' : `HTTP ${res.status}`)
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

    const featuredSet = new Set(INITIAL_FEATURED_REPOS.map((repo) => repo.fullName.toLowerCase()))
    cachedOther = data
      .filter((repo) => !featuredSet.has(repo.full_name.toLowerCase()))
      .map((repo) => ({
        fullName: repo.full_name,
        name: repo.name,
        description: repo.description || (repo.fork ? 'Forked GitHub 仓库' : 'GitHub 开源仓库'),
        language: repo.language || undefined,
        stars: typeof repo.stargazers_count === 'number' ? repo.stargazers_count : undefined,
        updatedAt: repo.updated_at,
        url: repo.html_url,
      }))

    writeCache(OTHER_CACHE_KEY, cachedOther)
    return cachedOther
  } catch (error) {
    const stale = readCache<GitHubRepoItem[]>(OTHER_CACHE_KEY, true)
    if (stale) {
      cachedOther = stale
      return stale
    }
    throw error
  }
}
