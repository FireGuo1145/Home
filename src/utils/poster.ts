export interface ArticlePosterData {
  slug: string
  title: string
  excerpt?: string
  date?: string
  categories?: string[]
  tags?: string[]
  cover?: string
  url: string
  siteName: string
  siteDesc: string
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return []
  const chars = Array.from(clean)
  const lines: string[] = []
  let current = ''

  for (let i = 0; i < chars.length; i++) {
    const next = current + chars[i]
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current)
      current = chars[i] === ' ' ? '' : chars[i]
      if (lines.length === maxLines) {
        const last = lines[maxLines - 1]
        lines[maxLines - 1] =
          last.length > 1 ? `${last.slice(0, -1).trimEnd()}…` : `${last}…`
        return lines
      }
    } else {
      current = next
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current)
  }
  return lines
}

export async function generateArticlePosterBlob(data: ArticlePosterData): Promise<Blob> {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark'
  const W = 960
  const PAD = 56
  const CARD_X = 48
  const CARD_Y = 48
  const CARD_W = W - CARD_X * 2
  const INNER_W = CARD_W - PAD * 2

  const [logoImg, coverImg] = await Promise.all([
    loadImage('/logo.webp'),
    data.cover ? loadImage(data.cover) : Promise.resolve(null),
  ])

  // Pre-measure text layout using offscreen canvas
  const measureCanvas = document.createElement('canvas')
  const mctx = measureCanvas.getContext('2d')!
  const fontSans =
    "'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', -apple-system, BlinkMacSystemFont, sans-serif"
  const fontMono = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace"

  mctx.font = `700 44px ${fontSans}`
  const titleLines = wrapText(mctx, data.title, INNER_W, 4)

  mctx.font = `400 24px ${fontSans}`
  const excerptLines = data.excerpt ? wrapText(mctx, data.excerpt, INNER_W, 5) : []

  const coverHeight = coverImg ? 360 : 0
  const tagsList = [...(data.categories ?? []), ...(data.tags ?? []).map((t) => `#${t}`)].slice(0, 5)

  let contentH = 0
  contentH += 72 // top brand row
  contentH += 36 // gap
  if (coverHeight > 0) {
    contentH += coverHeight + 36
  }
  if (tagsList.length > 0) {
    contentH += 38 + 20
  }
  contentH += titleLines.length * 60 + 22
  if (excerptLines.length > 0) {
    contentH += excerptLines.length * 40 + 28
  }
  contentH += 44 // spacer + divider
  contentH += 72 // footer

  const CARD_H = PAD * 2 + contentH
  const H = Math.max(760, CARD_H + CARD_Y * 2)

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!

  // Outer canvas background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H)
  if (isDark) {
    bgGrad.addColorStop(0, '#0b0c10')
    bgGrad.addColorStop(1, '#131620')
  } else {
    bgGrad.addColorStop(0, '#f4f7fb')
    bgGrad.addColorStop(1, '#eef2f7')
  }
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, W, H)

  // Soft ambient glow orbs
  const orb1 = ctx.createRadialGradient(W - 120, 110, 10, W - 120, 110, 320)
  orb1.addColorStop(0, isDark ? 'rgba(99, 102, 241, 0.24)' : 'rgba(99, 102, 241, 0.16)')
  orb1.addColorStop(1, 'rgba(99, 102, 241, 0)')
  ctx.fillStyle = orb1
  ctx.fillRect(0, 0, W, H)

  const orb2 = ctx.createRadialGradient(140, H - 120, 10, 140, H - 120, 300)
  orb2.addColorStop(0, isDark ? 'rgba(16, 185, 129, 0.18)' : 'rgba(16, 185, 129, 0.12)')
  orb2.addColorStop(1, 'rgba(16, 185, 129, 0)')
  ctx.fillStyle = orb2
  ctx.fillRect(0, 0, W, H)

  // Main card
  ctx.save()
  ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.48)' : 'rgba(15, 23, 42, 0.10)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 18
  drawRoundedRect(ctx, CARD_X, CARD_Y, CARD_W, CARD_H, 32)
  ctx.fillStyle = isDark ? '#14151a' : '#ffffff'
  ctx.fill()
  ctx.restore()

  drawRoundedRect(ctx, CARD_X, CARD_Y, CARD_W, CARD_H, 32)
  ctx.strokeStyle = isDark ? '#27272a' : '#e4e4e7'
  ctx.lineWidth = 2
  ctx.stroke()

  const textMain = isDark ? '#fafafa' : '#09090b'
  const textSub = isDark ? '#a1a1aa' : '#52525b'
  const textMuted = isDark ? '#71717a' : '#71717a'
  const subtleBg = isDark ? '#1e1f26' : '#f4f4f5'
  const borderCol = isDark ? '#2e303a' : '#e4e4e7'
  const accentCol = isDark ? '#60a5fa' : '#4b90b8'

  let y = CARD_Y + PAD
  const x = CARD_X + PAD

  // Brand header
  const avatarSize = 56
  if (logoImg) {
    ctx.save()
    drawRoundedRect(ctx, x, y, avatarSize, avatarSize, 16)
    ctx.clip()
    ctx.drawImage(logoImg, x, y, avatarSize, avatarSize)
    ctx.restore()
  } else {
    drawRoundedRect(ctx, x, y, avatarSize, avatarSize, 16)
    ctx.fillStyle = isDark ? '#fafafa' : '#18181b'
    ctx.fill()
    ctx.fillStyle = isDark ? '#09090b' : '#ffffff'
    ctx.font = `700 22px ${fontSans}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('FG', x + avatarSize / 2, y + avatarSize / 2)
  }

  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillStyle = textMain
  ctx.font = `700 24px ${fontSans}`
  ctx.fillText(data.siteName, x + avatarSize + 18, y + 4)

  ctx.fillStyle = textMuted
  ctx.font = `400 18px ${fontSans}`
  ctx.fillText(data.siteDesc, x + avatarSize + 18, y + 34)

  if (data.date) {
    ctx.textAlign = 'right'
    ctx.fillStyle = textMuted
    ctx.font = `500 18px ${fontMono}`
    ctx.fillText(data.date, CARD_X + CARD_W - PAD, y + 18)
    ctx.textAlign = 'left'
  }

  y += 72 + 36

  // Optional cover image
  if (coverImg && coverHeight > 0) {
    ctx.save()
    drawRoundedRect(ctx, x, y, INNER_W, coverHeight, 20)
    ctx.clip()
    const scale = Math.max(INNER_W / coverImg.width, coverHeight / coverImg.height)
    const dw = coverImg.width * scale
    const dh = coverImg.height * scale
    ctx.drawImage(coverImg, x + (INNER_W - dw) / 2, y + (coverHeight - dh) / 2, dw, dh)
    ctx.restore()

    drawRoundedRect(ctx, x, y, INNER_W, coverHeight, 20)
    ctx.strokeStyle = borderCol
    ctx.lineWidth = 1.5
    ctx.stroke()

    y += coverHeight + 36
  }

  // Tags & categories
  if (tagsList.length > 0) {
    ctx.font = `500 18px ${fontSans}`
    let tx = x
    for (const label of tagsList) {
      const tw = ctx.measureText(label).width + 28
      if (tx + tw > CARD_X + CARD_W - PAD) break
      drawRoundedRect(ctx, tx, y, tw, 36, 18)
      ctx.fillStyle = subtleBg
      ctx.fill()
      ctx.strokeStyle = borderCol
      ctx.lineWidth = 1.2
      ctx.stroke()

      ctx.fillStyle = textSub
      ctx.textBaseline = 'middle'
      ctx.fillText(label, tx + 14, y + 18.5)
      tx += tw + 10
    }
    ctx.textBaseline = 'top'
    y += 38 + 20
  }

  // Title
  ctx.fillStyle = textMain
  ctx.font = `700 44px ${fontSans}`
  for (const line of titleLines) {
    ctx.fillText(line, x, y)
    y += 60
  }
  y += 22

  // Excerpt
  if (excerptLines.length > 0) {
    ctx.fillStyle = textSub
    ctx.font = `400 24px ${fontSans}`
    for (const line of excerptLines) {
      ctx.fillText(line, x, y)
      y += 40
    }
    y += 28
  }

  // Divider
  y += 16
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(CARD_X + CARD_W - PAD, y)
  ctx.strokeStyle = borderCol
  ctx.lineWidth = 1.5
  ctx.stroke()
  y += 28

  // Footer
  ctx.fillStyle = accentCol
  ctx.font = `600 20px ${fontMono}`
  ctx.fillText('READ FULL ARTICLE', x, y)

  const displayUrl = data.url.replace(/^https?:\/\//, '')
  ctx.fillStyle = textMuted
  ctx.font = `400 18px ${fontMono}`
  const urlLines = wrapText(ctx, displayUrl, INNER_W, 1)
  ctx.fillText(urlLines[0] ?? displayUrl, x, y + 32)

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('Failed to generate poster blob'))
    }, 'image/png')
  })
}
