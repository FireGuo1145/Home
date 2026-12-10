const FEATURED_REPOS = [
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

const USERNAME = 'FireGuo1145'

export default async function handler(req, res) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'FireGuo-Home',
  }
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  }

  try {
    const [featuredResults, userRes] = await Promise.all([
      Promise.allSettled(
        FEATURED_REPOS.map(async (repo) => {
          const r = await fetch(`https://api.github.com/repos/${repo.fullName}`, { headers })
          if (!r.ok) return repo
          const d = await r.json()
          return {
            ...repo,
            description: d.description || repo.description,
            language: d.language || undefined,
            stars: typeof d.stargazers_count === 'number' ? d.stargazers_count : undefined,
            updatedAt: d.updated_at,
          }
        }),
      ),
      fetch(`https://api.github.com/users/${USERNAME}/repos?sort=updated&per_page=100`, {
        headers,
      }),
    ])

    const featured = featuredResults.map((r, i) =>
      r.status === 'fulfilled' ? r.value : FEATURED_REPOS[i],
    )

    let other = []
    if (userRes.ok) {
      const list = await userRes.json()
      const featuredSet = new Set(FEATURED_REPOS.map((r) => r.fullName.toLowerCase()))
      other = list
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
    }

    // Vercel Edge CDN 缓存 8 分钟（4次请求/轮 × 7.5轮/小时 = 30次/小时，刚好用满匿名额度一半）
    res.setHeader('Cache-Control', 'public, s-maxage=480, stale-while-revalidate=86400')
    return res.status(200).json({ featured, other })
  } catch {
    return res.status(502).json({ error: 'Failed to fetch GitHub repositories' })
  }
}
