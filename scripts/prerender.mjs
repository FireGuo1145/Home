import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const distDir = path.join(rootDir, 'dist')
const ssrDir = path.join(rootDir, 'dist-ssr')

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
    description: 'FireGuo 的开源仓库、个人网站与博客文章列表。',
  },
  {
    route: '/status',
    file: 'status/index.html',
    title: '网站状态检测 — FireGuoの小窝',
    description: 'FireGuo 个人站点与在线服务实时运行状态监测。',
  },
  {
    route: '/links',
    file: 'links/index.html',
    title: '友情链接 — FireGuoの小窝',
    description: 'FireGuoの小窝友情链接列表与申请方式。',
  },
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
      `<meta name="description" content="${page.description}" />`,
    )

  const outPath = path.join(distDir, page.file)
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, html, 'utf-8')
  console.log(`Prerendered: ${page.route} -> dist/${page.file}`)
}

fs.rmSync(ssrDir, { recursive: true, force: true })
