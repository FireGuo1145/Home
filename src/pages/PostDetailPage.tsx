import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { allPosts, getPostBySlug } from '../data/posts.ts'
import { ImageLightbox, type LightboxSlide } from '../components/ImageLightbox.tsx'
import { TwikooComments } from '../components/TwikooComments.tsx'
import { useI18n } from '../i18n/index.tsx'

export function PostDetailPage() {
  const { slug = '' } = useParams()
  const location = useLocation()
  const { t } = useI18n()
  const post = getPostBySlug(slug)
  const articleRef = useRef<HTMLElement | null>(null)
  const [lightboxState, setLightboxState] = useState<{
    open: boolean
    slides: LightboxSlide[]
    index: number
  }>({ open: false, slides: [], index: 0 })

  const openArticleLightbox = (targetSrc: string, targetAlt?: string) => {
    const imgs = articleRef.current
      ? Array.from(articleRef.current.querySelectorAll<HTMLImageElement>('img.post-cover, .markdown-body img'))
      : []
    const slides: LightboxSlide[] = []
    let targetIndex = -1

    for (const img of imgs) {
      const src = img.currentSrc || img.src
      if (!src) continue
      if (targetIndex === -1 && (src === targetSrc || img.getAttribute('src') === targetSrc)) {
        targetIndex = slides.length
      }
      slides.push({
        src,
        alt: img.alt || post?.title || '文章配图',
      })
    }

    if (slides.length === 0) {
      slides.push({ src: targetSrc, alt: targetAlt || post?.title || '文章配图' })
      targetIndex = 0
    } else if (targetIndex === -1) {
      targetIndex = 0
    }

    setLightboxState({ open: true, slides, index: targetIndex })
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
        openArticleLightbox(imgSrc, img.alt || post?.title || '文章配图')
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

  const index = allPosts.findIndex((p) => p.slug === post.slug)
  const prevPost = index > 0 ? allPosts[index - 1] : null
  const nextPost = index >= 0 && index < allPosts.length - 1 ? allPosts[index + 1] : null

  return (
    <>
      <article
        ref={articleRef}
        className="card reveal stagger-1"
        data-pagefind-body
        data-pagefind-meta={`slug:${post.slug}`}
      >
        <div className="post-header">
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

          <h1 className="post-title" data-pagefind-meta="title">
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
        </div>

        {post.cover && (
          <img
            src={post.cover}
            alt={post.title}
            className="post-cover"
            loading="lazy"
            style={{ cursor: 'zoom-in' }}
            onClick={(e) => {
              const img = e.currentTarget
              openArticleLightbox(img.currentSrc || img.src || post.cover!, post.title)
            }}
          />
        )}

        <div
          className="markdown-body"
          onClick={handleBodyClick}
          dangerouslySetInnerHTML={{ __html: post.html }}
        />
      </article>

      <TwikooComments />

      <ImageLightbox
        open={lightboxState.open}
        slides={lightboxState.slides}
        index={lightboxState.index}
        onClose={() => setLightboxState((prev) => ({ ...prev, open: false }))}
      />

      <nav className="post-nav-grid" aria-label="文章导航">
        {prevPost ? (
          <Link to={prevPost.permalink} className="card card-interactive post-nav-card">
            <span className="eyebrow" style={{ marginBottom: 4 }}>
              {t('prevPost')}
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
              {t('nextPost')}
            </span>
            <span className="card-title" style={{ marginBottom: 0 }}>
              {nextPost.title}
            </span>
          </Link>
        ) : (
          <div />
        )}
      </nav>
    </>
  )
}
