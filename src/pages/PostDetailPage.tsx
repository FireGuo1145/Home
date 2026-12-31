import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { allPosts, getPostBySlug } from '../data/posts.ts'
import { getCollectionContextForPost } from '../data/collections.ts'
import { openImageLightbox, type LightboxSlide } from '../components/ImageLightbox.tsx'
import { TwikooComments } from '../components/TwikooComments.tsx'
import { CollectionArticleBanner, CollectionDrawer } from '../components/CollectionDrawer.tsx'
import {
  captureReturnTransition,
  playDetailTransition,
} from '../utils/titleTransition.ts'
import {
  ArticleFloatingActions,
  DEFAULT_READING_SETTINGS,
  loadReadingSettings,
  saveReadingSettings,
  type ReadingSettings,
  type TocHeading,
} from '../components/ArticleFloatingActions.tsx'
import { useI18n } from '../i18n/index.tsx'

export function PostDetailPage() {
  const { slug = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { t } = useI18n()

  const handleGoBack = () => {
    if (window.history.length > 1 && window.history.state?.idx > 0) {
      void navigate(-1)
    } else {
      void navigate('/archives')
    }
  }
  const post = getPostBySlug(slug)
  const articleRef = useRef<HTMLElement | null>(null)
  const titleRef = useRef<HTMLHeadingElement | null>(null)
  const coverRef = useRef<HTMLImageElement | null>(null)
  const commentsRef = useRef<HTMLDivElement | null>(null)
  const [readingSettings, setReadingSettings] = useState<ReadingSettings>(DEFAULT_READING_SETTINGS)
  const [headings, setHeadings] = useState<TocHeading[]>([])
  const [activeHeadingId, setActiveHeadingId] = useState('')
  const [collectionOpen, setCollectionOpen] = useState(false)

  useEffect(() => {
    setCollectionOpen(false)
  }, [slug])

  // Apply reading layout synchronously before measuring title/cover coordinates to prevent horizontal offset
  useLayoutEffect(() => {
    const loaded = loadReadingSettings()
    setReadingSettings(loaded)
    const root = document.documentElement
    root.dataset.readingLayout = loaded.layout

    const titleEl = titleRef.current
    const coverEl = coverRef.current
    const mountedAt = Date.now()
    const stopEnterAnim = post
      ? playDetailTransition(post.slug, titleEl, coverEl)
      : undefined

    return () => {
      stopEnterAnim?.()
      if (post && Date.now() - mountedAt > 80) {
        captureReturnTransition(post.slug, titleEl, coverEl)
      }
      delete root.dataset.readingLayout
    }
  }, [post])

  useEffect(() => {
    document.documentElement.dataset.readingLayout = readingSettings.layout
  }, [readingSettings.layout])

  const handleChangeSettings = (next: ReadingSettings) => {
    if (next.layout !== readingSettings.layout) {
      document.documentElement.dataset.layoutTransition = 'true'
      window.setTimeout(() => {
        delete document.documentElement.dataset.layoutTransition
      }, 280)
    }
    setReadingSettings(next)
    saveReadingSettings(next)
  }

  // 提取目录标题 + 为代码块注入行号列
  useEffect(() => {
    const article = articleRef.current
    if (!article || !post) {
      setHeadings([])
      return
    }

    const body = article.querySelector('.markdown-body')
    if (!body) return

    const headingEls = Array.from(body.querySelectorAll<HTMLHeadingElement>('h2, h3, h4'))
    const extracted: TocHeading[] = []
    headingEls.forEach((el, idx) => {
      if (!el.id) {
        el.id = `heading-${idx + 1}`
      }
      const clone = el.cloneNode(true) as HTMLElement
      clone.querySelectorAll('.heading-anchor').forEach((n) => n.remove())
      const text = clone.textContent?.trim() ?? ''
      if (text) {
        extracted.push({
          id: el.id,
          text,
          level: Number(el.tagName.slice(1)),
        })
      }
    })
    setHeadings(extracted)

    const preEls = Array.from(body.querySelectorAll<HTMLPreElement>('pre'))
    preEls.forEach((pre) => {
      if (pre.querySelector('.code-line-gutter')) return
      const code = pre.querySelector('code')
      if (!code) return
      const raw = (code.textContent ?? '').replace(/\n$/, '')
      const lineCount = Math.max(1, raw.split('\n').length)
      const gutter = document.createElement('span')
      gutter.className = 'code-line-gutter'
      gutter.setAttribute('aria-hidden', 'true')
      gutter.textContent = Array.from({ length: lineCount }, (_, i) => String(i + 1)).join('\n')
      pre.insertBefore(gutter, pre.firstChild)
    })

    if (extracted.length === 0) return

    const updateActiveHeading = () => {
      const offset = 120
      let current = extracted[0].id
      for (const item of extracted) {
        const el = document.getElementById(item.id)
        if (!el) continue
        if (el.getBoundingClientRect().top <= offset) {
          current = item.id
        } else {
          break
        }
      }
      setActiveHeadingId(current)
    }

    updateActiveHeading()
    window.addEventListener('scroll', updateActiveHeading, { passive: true })
    return () => window.removeEventListener('scroll', updateActiveHeading)
  }, [post])

  const openArticleLightbox = (clickedImg: HTMLImageElement, fallbackSrc: string, fallbackAlt?: string) => {
    const imgs = articleRef.current
      ? Array.from(articleRef.current.querySelectorAll<HTMLImageElement>('img.post-cover, .markdown-body img'))
      : []
    const slides: LightboxSlide[] = []
    let targetIndex = -1

    for (const img of imgs) {
      const src = img.currentSrc || img.src
      if (!src) continue
      if (targetIndex === -1 && (img === clickedImg || src === fallbackSrc)) {
        targetIndex = slides.length
      }
      slides.push({
        src,
        alt: img.alt || post?.title || '文章配图',
        element: img,
      })
    }

    if (slides.length === 0) {
      slides.push({
        src: fallbackSrc,
        alt: fallbackAlt || post?.title || '文章配图',
        element: clickedImg,
      })
      targetIndex = 0
    } else if (targetIndex === -1) {
      targetIndex = 0
    }

    void openImageLightbox(slides, targetIndex)
  }

  useEffect(() => {
    if (!location.hash) return
    const id = decodeURIComponent(location.hash.slice(1))
    const el = document.getElementById(id)
    if (el) {
      window.setTimeout(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 60)
    }
  }, [location.hash, slug])

  const handleBodyClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement

    // 代码块复制按钮
    const copyBtn = target.closest('.code-copy-btn') as HTMLButtonElement | null
    if (copyBtn) {
      const codeEl = copyBtn.closest('.code-block-wrap')?.querySelector('pre code')
      const text = codeEl?.textContent ?? ''
      if (text && navigator.clipboard) {
        void navigator.clipboard.writeText(text).then(() => {
          copyBtn.textContent = '已复制 ✓'
          copyBtn.classList.add('copied')
          window.setTimeout(() => {
            copyBtn.textContent = '复制'
            copyBtn.classList.remove('copied')
          }, 1600)
        })
      }
      return
    }

    // 文章内图片点击放大
    if (target.tagName === 'IMG') {
      const img = target as HTMLImageElement
      const imgSrc = img.currentSrc || img.src
      if (imgSrc) {
        openArticleLightbox(img, imgSrc, img.alt || post?.title || '文章配图')
      }
    }
  }

  if (!post) {
    return (
      <section className="card reveal stagger-1">
        <p className="eyebrow">404</p>
        <h1 className="section-title">{t('postNotFound')}</h1>
        <p className="card-text" style={{ marginBottom: 20 }}>
          <code>{slug}</code>
        </p>
        <Link to="/archives" className="btn btn-primary">
          {t('backArchives')}
        </Link>
      </section>
    )
  }

  const collectionCtx = getCollectionContextForPost(post.slug)
  const index = allPosts.findIndex((p) => p.slug === post.slug)
  const prevPost = collectionCtx
    ? (collectionCtx.prevItem?.post ?? null)
    : index > 0
      ? allPosts[index - 1]
      : null
  const nextPost = collectionCtx
    ? (collectionCtx.nextItem?.post ?? null)
    : index >= 0 && index < allPosts.length - 1
      ? allPosts[index + 1]
      : null
  const prevLabel = collectionCtx?.prevItem
    ? `${t('prevChapter')} · ${collectionCtx.prevItem.number}`
    : t('prevPost')
  const nextLabel = collectionCtx?.nextItem
    ? `${t('nextChapter')} · ${collectionCtx.nextItem.number}`
    : t('nextPost')

  const articleClasses = [
    'card',
    'reveal',
    'stagger-1',
    readingSettings.showLineNumbers ? 'code-line-numbers-on' : '',
    readingSettings.wordWrap ? 'code-word-wrap-on' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <>
      <article
        ref={articleRef}
        className={articleClasses}
        data-reading-font={readingSettings.fontSize}
        data-pagefind-body
        data-pagefind-meta={`slug:${post.slug}`}
      >
        <div className="post-header">
          <button type="button" className="post-back-btn" onClick={handleGoBack}>
            <span aria-hidden="true">←</span>
            <span>{t('backBtn')}</span>
          </button>

          <div className="post-meta-row">
            {post.pinned && (
              <span className="tag" data-pagefind-ignore>
                置顶
              </span>
            )}
            {post.date && <span className="info-meta">{post.date}</span>}
            {post.categories.map((cat) => (
              <Link key={cat} to={`/categories/${encodeURIComponent(cat)}`} className="tag">
                {cat}
              </Link>
            ))}
          </div>

          <h1 ref={titleRef} className="post-title" data-pagefind-meta="title">
            {post.title}
          </h1>

          {post.tags.length > 0 && (
            <div className="tag-list" style={{ marginTop: 12 }}>
              {post.tags.map((tag) => (
                <Link key={tag} to={`/tags/${encodeURIComponent(tag)}`} className="tag tag-link">
                  # {tag}
                </Link>
              ))}
            </div>
          )}

          {collectionCtx && (
            <CollectionArticleBanner
              context={collectionCtx}
              onOpen={() => setCollectionOpen(true)}
            />
          )}
        </div>

        {post.cover && (
          <img
            ref={coverRef}
            src={post.cover}
            alt={post.title}
            className="post-cover"
            loading="eager"
            style={{ cursor: 'zoom-in' }}
            onClick={(e) => {
              const img = e.currentTarget
              openArticleLightbox(img, img.currentSrc || img.src || post.cover!, post.title)
            }}
          />
        )}

        <div
          className="markdown-body"
          onClick={handleBodyClick}
          dangerouslySetInnerHTML={{ __html: post.html }}
        />
      </article>

      <div ref={commentsRef} id="post-comments">
        <TwikooComments />
      </div>

      <nav className="post-nav-grid" aria-label="文章导航">
        {prevPost ? (
          <Link to={prevPost.permalink} className="card card-interactive post-nav-card">
            <span className="eyebrow" style={{ marginBottom: 4 }}>
              {prevLabel}
            </span>
            <span className="card-title" style={{ marginBottom: 0 }}>
              {prevPost.title}
            </span>
          </Link>
        ) : (
          <div />
        )}

        {nextPost ? (
          <Link
            to={nextPost.permalink}
            className="card card-interactive post-nav-card"
            style={{ textAlign: 'right' }}
          >
            <span className="eyebrow" style={{ marginBottom: 4 }}>
              {nextLabel}
            </span>
            <span className="card-title" style={{ marginBottom: 0 }}>
              {nextPost.title}
            </span>
          </Link>
        ) : (
          <div />
        )}
      </nav>

      {collectionCtx && (
        <CollectionDrawer
          context={collectionCtx}
          open={collectionOpen}
          onOpenChange={setCollectionOpen}
        />
      )}

      <ArticleFloatingActions
        post={{
          slug: post.slug,
          title: post.title,
          excerpt: post.excerpt,
          date: post.date,
          categories: post.categories,
          tags: post.tags,
          cover: post.cover,
        }}
        settings={readingSettings}
        onChangeSettings={handleChangeSettings}
        headings={headings}
        activeHeadingId={activeHeadingId}
        hasCollection={Boolean(collectionCtx)}
        collectionOpen={collectionOpen}
        onToggleCollection={() => setCollectionOpen((v) => !v)}
        onScrollToComments={() => {
          commentsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }}
        onSelectHeading={(id) => {
          document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }}
      />
    </>
  )
}
