import { marked } from 'marked'
import hljs from 'highlight.js/lib/common'
import katex from 'katex'

function renderKatex(tex: string, displayMode: boolean): string {
  return katex.renderToString(tex, {
    displayMode,
    throwOnError: false,
    strict: 'ignore',
  })
}

// 支持 $...$ 行内公式与 $$...$$ 独立公式
marked.use({
  extensions: [
    {
      name: 'blockMath',
      level: 'block',
      start(src: string) {
        const idx = src.indexOf('$$')
        return idx === -1 ? undefined : idx
      },
      tokenizer(src: string) {
        const match = /^\$\$([\s\S]+?)\$\$(?:\n|$)/.exec(src)
        if (!match) return undefined
        return { type: 'blockMath', raw: match[0], text: match[1].trim(), displayMode: true }
      },
      renderer(token) {
        return `<div class="math-block">${renderKatex(token.text, true)}</div>`
      },
    },
    {
      name: 'inlineMath',
      level: 'inline',
      start(src: string) {
        const idx = src.indexOf('$')
        return idx === -1 ? undefined : idx
      },
      tokenizer(src: string) {
        const match = /^\$(?!\$)((?:\\.|[^$\\\n])+?)\$(?!\$)/.exec(src)
        if (!match) return undefined
        return { type: 'inlineMath', raw: match[0], text: match[1].trim() }
      },
      renderer(token) {
        return renderKatex(token.text, false)
      },
    },
  ],
})

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ')
}

function highlightCodeBlocks(html: string): string {
  return html.replace(
    /<pre([^>]*)><code([^>]*)>([\s\S]*?)<\/code><\/pre>/g,
    (_match, preAttrs: string, codeAttrs: string, codeContent: string) => {
      const langMatch = codeAttrs.match(/class="[^"]*language-([A-Za-z0-9_+-]+)/)
      const lang = langMatch?.[1]
      const decoded = decodeHtmlEntities(codeContent)
      let displayLang = lang || 'text'
      let highlighted = codeContent

      try {
        if (lang && hljs.getLanguage(lang)) {
          highlighted = hljs.highlight(decoded, { language: lang }).value
        } else {
          const auto = hljs.highlightAuto(decoded)
          if (auto.relevance >= 5) {
            highlighted = auto.value
            if (auto.language) displayLang = auto.language
          }
        }
      } catch {
        // fallback to raw codeContent
      }

      const langClass = lang ? ` language-${lang}` : ''
      return `<div class="code-block-wrap"><div class="code-block-header" data-pagefind-ignore><span class="code-block-lang">${displayLang}</span><button type="button" class="code-copy-btn">复制</button></div><pre${preAttrs}><code class="hljs${langClass}">${highlighted}</code></pre></div>`
    },
  )
}

function addHeadingAnchors(html: string): string {
  const used = new Map<string, number>()
  return html.replace(
    /<(h[1-6])([^>]*)>([\s\S]*?)<\/\1>/gi,
    (_match, tag: string, attrs: string, inner: string) => {
      const plain = inner
        .replace(/<[^>]+>/g, '')
        .trim()
      const base =
        plain
          .toLowerCase()
          .replace(/[^\w\u4e00-\u9fff\s-]/g, '')
          .replace(/\s+/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '') || 'section'
      const count = used.get(base) ?? 0
      used.set(base, count + 1)
      const id = count === 0 ? base : `${base}-${count + 1}`
      const cleanAttrs = attrs.replace(/\s+id="[^"]*"/i, '')
      return `<${tag}${cleanAttrs} id="${id}">${inner}<a class="heading-anchor" href="#${encodeURIComponent(id)}" aria-label="复制标题锚点" data-pagefind-ignore>#</a></${tag}>`
    },
  )
}

export interface BlogPost {
  slug: string
  title: string
  date: string
  timestamp: number
  categories: string[]
  tags: string[]
  excerpt: string
  plainText: string
  cover?: string
  pinned: boolean
  content: string
  html: string
  permalink: string
}

export interface TaxonomyCount {
  name: string
  count: number
}

interface FrontmatterData {
  title?: string
  slug?: string
  date?: string
  publishTime?: string
  categories?: string[]
  category?: string
  tags?: string[]
  excerpt?: string
  summary?: string
  cover?: string
  pinned?: boolean
}

function unquote(value: string): string {
  const trimmed = value.trim()
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1)
  }
  return trimmed
}

function parseFrontmatter(raw: string): { data: FrontmatterData; body: string } {
  const normalized = raw.replace(/\r\n/g, '\n')
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  if (!match) {
    return { data: {}, body: normalized }
  }

  const yamlText = match[1]
  const body = match[2]
  const data: Record<string, unknown> = {}
  let currentArrayKey: string | null = null

  for (const line of yamlText.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue

    if (trimmed.startsWith('- ') && currentArrayKey) {
      const arr = (data[currentArrayKey] as string[]) ?? []
      arr.push(unquote(trimmed.slice(2)))
      data[currentArrayKey] = arr
      continue
    }

    const kvMatch = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/)
    if (!kvMatch) continue

    const key = kvMatch[1]
    const rawVal = kvMatch[2].trim()

    if (rawVal === '') {
      currentArrayKey = key
      data[key] = []
      continue
    }

    currentArrayKey = null

    if (rawVal.startsWith('[') && rawVal.endsWith(']')) {
      const inner = rawVal.slice(1, -1).trim()
      data[key] = inner
        ? inner
            .split(',')
            .map((item) => unquote(item))
            .filter(Boolean)
        : []
    } else if (rawVal === 'true' || rawVal === 'false') {
      data[key] = rawVal === 'true'
    } else {
      data[key] = unquote(rawVal)
    }
  }

  return { data: data as FrontmatterData, body }
}

function stripMarkdown(md: string, keepCode = false): string {
  const withoutCode = keepCode
    ? md.replace(/```[^\n]*\n([\s\S]*?)```/g, ' $1 ')
    : md.replace(/```[\s\S]*?```/g, '')
  const stripped = withoutCode
    .replace(/<\/?(?:p|div|br|li|ul|ol|h[1-6]|blockquote|pre|tr|td|th|section|article|hr)\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>]/g, '')
  return decodeHtmlEntities(stripped)
    .replace(/\s+/g, ' ')
    .trim()
}

function formatDate(raw?: string): { text: string; ts: number } {
  if (!raw) return { text: '', ts: 0 }
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return { text: raw, ts: 0 }
  const text = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`
  return { text, ts: d.getTime() }
}

function toStringArray(val?: string[] | string): string[] {
  if (!val) return []
  return Array.isArray(val) ? val.filter(Boolean) : [val].filter(Boolean)
}

const rawModules = import.meta.glob('../../posts/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

export const allPosts: BlogPost[] = Object.entries(rawModules)
  .map(([filePath, raw]) => {
    const fileName = filePath.split('/').pop()?.replace(/\.md$/i, '') ?? 'untitled'
    const { data, body } = parseFrontmatter(raw)
    const slug = (data.slug || fileName).trim()
    const title = (data.title || slug).trim()
    const { text: date, ts: timestamp } = formatDate(data.date || data.publishTime)
    const categories = toStringArray(data.categories ?? data.category)
    const tags = toStringArray(data.tags)
    const plain = stripMarkdown(body, false)
    const plainText = stripMarkdown(body, true)
    const excerpt = (data.excerpt || data.summary || plain.slice(0, 140)).trim()
    const isHtmlBody = /^\s*<(?:p|h[1-6]|div|pre|blockquote|figure|ul|ol|table|section)\b/i.test(body)
    const rawHtml = isHtmlBody ? body : marked.parse(body, { async: false, gfm: true })
    const html = addHeadingAnchors(highlightCodeBlocks(rawHtml))

    return {
      slug,
      title,
      date,
      timestamp,
      categories,
      tags,
      excerpt,
      plainText,
      cover: data.cover,
      pinned: Boolean(data.pinned),
      content: body,
      html,
      permalink: `/archives/${encodeURIComponent(slug)}`,
    }
  })
  .sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    return b.timestamp - a.timestamp
  })

export function getPostBySlug(slug: string): BlogPost | undefined {
  const clean = slug.replace(/^\/+|\/+$/g, '')
  const decoded = decodeURIComponent(clean)
  return allPosts.find((p) => p.slug === decoded || p.slug === clean)
}

function buildTaxonomy(getter: (post: BlogPost) => string[]): TaxonomyCount[] {
  const map = new Map<string, number>()
  for (const post of allPosts) {
    for (const item of getter(post)) {
      map.set(item, (map.get(item) ?? 0) + 1)
    }
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'))
}

export const allTags: TaxonomyCount[] = buildTaxonomy((p) => p.tags)
export const allCategories: TaxonomyCount[] = buildTaxonomy((p) => p.categories)

export function getPostsByTag(tag: string): BlogPost[] {
  const decoded = decodeURIComponent(tag)
  return allPosts.filter((p) => p.tags.includes(decoded))
}

export function getPostsByCategory(category: string): BlogPost[] {
  const decoded = decodeURIComponent(category)
  return allPosts.filter((p) => p.categories.includes(decoded))
}
