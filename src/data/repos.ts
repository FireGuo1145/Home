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

let cachedFeatured: GitHubRepoItem[] | null = null
let cachedOther: GitHubRepoItem[] | null = null

export async function fetchFeaturedRepos(): Promise<GitHubRepoItem[]> {
  if (cachedFeatured) return cachedFeatured

  const results = await Promise.allSettled(
    INITIAL_FEATURED_REPOS.map(async (repo) => {
      const res = await fetch(`https://api.github.com/repos/${repo.fullName}`)
      if (!res.ok) return repo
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

  cachedFeatured = results.map((r, i) =>
    r.status === 'fulfilled' ? r.value : INITIAL_FEATURED_REPOS[i],
  )
  return cachedFeatured
}

export async function fetchUserOtherRepos(username = 'FireGuo1145'): Promise<GitHubRepoItem[]> {
  if (cachedOther) return cachedOther

  const res = await fetch(
    `https://api.github.com/users/${username}/repos?sort=updated&per_page=100`,
  )
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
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

  return cachedOther
}
