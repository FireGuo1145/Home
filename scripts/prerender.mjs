import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const distDir = path.join(rootDir, 'dist')
const ssrDir = path.join(rootDir, 'dist-ssr')
const postsDir = path.join(rootDir, 'posts')

function collectMarkdownFiles(dir) {
  if (!fs.existsSync(dir)) return []
  const files = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...collectMarkdownFiles(full))
    else if (entry.isFile() && entry.name.endsWith('.md')) files.push(full)
  }
  return files
}

function extractPostMeta(filePath) {
  const raw = fs.readFileSync(filePath, 'utf-8').replace(/\r\n/g, '\n')
  const fileName = path.basename(filePath, '.md')
  const match = raw.match(/^---\n([\s\S]*?)\n---/)
  const yaml = match ? match[1] : ''
  const getVal = (key) => {
    const m = yaml.match(new RegExp(`^${key}\\s*:\\s*(.+)$`, 'm'))
    return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : ''
  }
  const getList = (key) => {
    const inline = yaml.match(new RegExp(`^${key}\\s*:\\s*\\[([^\\]]*)\\]`, 'm'))
    if (inline) {
      return inline[1]
        .split(',')
        .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean)
    }
    const block = yaml.match(new RegExp(`^${key}\\s*:\\s*\\n((?:\\s*-\\s+.+\\n?)+)`, 'm'))
    if (!block) return []
    return block[1]
      .split('\n')
      .map((l) => l.replace(/^\s*-\s+/, '').trim().replace(/^['"]|['"]$/g, ''))
      .filter(Boolean)
  }

  const slug = getVal('slug') || fileName
  const title = getVal('title') || slug
  const date = getVal('date') || getVal('publishTime') || ''
  const excerpt = getVal('excerpt') || getVal('summary') || `${title} — FireGuoの小窝`
  const tags = getList('tags')
  const categories = getList('categories')
  return { slug, title, date, excerpt, tags, categories }
}

const SITE_URL = 'https://fireguo.com'

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

const postMetas = collectMarkdownFiles(postsDir)
  .map(extractPostMeta)
  .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
const tagSet = new Set(postMetas.flatMap((p) => p.tags))
const catSet = new Set(postMetas.flatMap((p) => p.categories))

function extractCollectionMetas() {
  const filePath = path.join(rootDir, 'src', 'data', 'collections.ts')
  if (!fs.existsSync(filePath)) return []
  const raw = fs.readFileSync(filePath, 'utf-8')
  const matches = [
    ...raw.matchAll(
      /slug:\s*'([^']+)'[\s\S]*?title:\s*'([^']+)'[\s\S]*?description:\s*(?:'([^']*)'|\n\s*'([^']*)')/g,
    ),
  ]
  return matches.map((m) => ({
    slug: m[1],
    title: m[2],
    description: m[3] || m[4] || m[2],
  }))
}

const collectionMetas = extractCollectionMetas()

const pages = [
  {
    route: '/',
    file: 'index.html',
    title: 'FireGuoの小窝 — 沧海桑田，人也是',
    description: 'FireGuoの小窝 — 沧海桑田，人也是。开发者、Linux 爱好者、开源技术爱好者的个人主页。',
  },
  {
    route: '/projects',
    file: 'projects/index.html',
    title: '项目 — FireGuoの小窝',
    description: 'FireGuo 的开源仓库与精选项目。',
  },
  {
    route: '/sites',
    file: 'sites/index.html',
    title: '我的网站 — FireGuoの小窝',
    description: 'FireGuo 维护的个人站点与在线服务。',
  },
  {
    route: '/status',
    file: 'status/index.html',
    title: '网站状态检测 — FireGuoの小窝',
    description: 'FireGuo 个人站点与在线服务实时运行状态监测。',
  },
  {
    route: '/playlist',
    file: 'playlist/index.html',
    title: '歌单 — FireGuoの小窝',
    description: 'FireGuo 喜欢的网易云音乐歌单列表。',
  },
  {
    route: '/links',
    file: 'links/index.html',
    title: '友情链接 — FireGuoの小窝',
    description: 'FireGuoの小窝友情链接列表与申请方式。',
  },
  {
    route: '/archives',
    file: 'archives/index.html',
    title: '文章归档 — FireGuoの小窝',
    description: 'FireGuoの小窝全部文章归档。',
  },
  {
    route: '/collections',
    file: 'collections/index.html',
    title: '集合 — FireGuoの小窝',
    description: 'FireGuoの小窝专题文章集合目录。',
  },
  {
    route: '/memo',
    file: 'memo/index.html',
    title: '空间 — FireGuoの小窝',
    description: 'FireGuo 的日常碎碎念与空间动态。',
  },
  ...collectionMetas.map((c) => ({
    route: `/collections/${encodeURIComponent(c.slug)}`,
    file: `collections/${c.slug}/index.html`,
    title: `${c.title} — 集合 — FireGuoの小窝`,
    description: c.description,
  })),
  {
    route: '/tags',
    file: 'tags/index.html',
    title: '标签 — FireGuoの小窝',
    description: 'FireGuoの小窝文章标签列表。',
  },
  {
    route: '/categories',
    file: 'categories/index.html',
    title: '分类 — FireGuoの小窝',
    description: 'FireGuoの小窝文章分类列表。',
  },
  ...postMetas.map((p) => ({
    route: `/archives/${encodeURIComponent(p.slug)}`,
    file: `archives/${p.slug}/index.html`,
    title: `${p.title} — FireGuoの小窝`,
    description: p.excerpt,
  })),
  ...Array.from(tagSet).map((tag) => ({
    route: `/tags/${encodeURIComponent(tag)}`,
    file: `tags/${tag}/index.html`,
    title: `#${tag} — 标签 — FireGuoの小窝`,
    description: `FireGuoの小窝标签「${tag}」下的全部文章。`,
  })),
  ...Array.from(catSet).map((cat) => ({
    route: `/categories/${encodeURIComponent(cat)}`,
    file: `categories/${cat}/index.html`,
    title: `${cat} — 分类 — FireGuoの小窝`,
    description: `FireGuoの小窝分类「${cat}」下的全部文章。`,
  })),
]

const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8')
const serverEntryPath = path.join(ssrDir, 'entry-server.js')
const { render } = await import(pathToFileURL(serverEntryPath).href)

for (const page of pages) {
  const appHtml = await render(page.route)
  const html = template
    .replace('<!--app-html-->', appHtml)
    .replace(/<title>.*?<\/title>/, `<title>${page.title}</title>`)
    .replace(
      /<meta name="description" content=".*?" \/>/,
      `<meta name="description" content="${page.description.replace(/"/g, '&quot;')}" />`,
    )

  const outPath = path.join(distDir, page.file)
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, html, 'utf-8')
  console.log(`Prerendered: ${page.route} -> dist/${page.file}`)
}

// 生成 sitemap.xml
const today = new Date().toISOString().slice(0, 10)
const sitemapUrls = pages.map((p) => {
  const post = postMetas.find((m) => `/archives/${encodeURIComponent(m.slug)}` === p.route)
  const lastmod = post?.date ? post.date.slice(0, 10) : today
  const loc = `${SITE_URL}${p.route === '/' ? '/' : p.route}`
  return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${escapeXml(lastmod)}</lastmod>\n  </url>`
})
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls.join('\n')}\n</urlset>\n`
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf-8')
console.log(`Generated: dist/sitemap.xml (${pages.length} URLs)`)

// 生成 rss.xml 与 feed.xml
const rssItems = postMetas.map((p) => {
  const link = `${SITE_URL}/archives/${encodeURIComponent(p.slug)}`
  const pubDate = p.date ? new Date(p.date).toUTCString() : new Date().toUTCString()
  const cats = p.categories.map((c) => `      <category>${escapeXml(c)}</category>`).join('\n')
  return [
    '    <item>',
    `      <title>${escapeXml(p.title)}</title>`,
    `      <link>${escapeXml(link)}</link>`,
    `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
    `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
    `      <description>${escapeXml(p.excerpt)}</description>`,
    cats,
    '    </item>',
  ]
    .filter(Boolean)
    .join('\n')
})
const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>FireGuoの小窝</title>
    <link>${SITE_URL}</link>
    <description>沧海桑田，人也是</description>
    <language>zh-CN</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${rssItems.join('\n')}
  </channel>
</rss>
`
fs.writeFileSync(path.join(distDir, 'rss.xml'), rssXml, 'utf-8')
fs.writeFileSync(path.join(distDir, 'feed.xml'), rssXml, 'utf-8')
console.log(`Generated: dist/rss.xml & dist/feed.xml (${postMetas.length} items)`)

fs.rmSync(ssrDir, { recursive: true, force: true })
