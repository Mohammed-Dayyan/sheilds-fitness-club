import { gym } from '../lib/gym'
import { tok } from '../theme/tokens'

export interface PosterData {
  title: string
  line: string
  prices: { label: string; price: number; was?: number; bonus?: number }[]
  perks: string[]
  ends: string
  slotsLeft: number | null
}

const DISPLAY = '"Anton", Impact, sans-serif'
const SANS = '"Archivo Variable", Archivo, sans-serif'

function fit(ctx: CanvasRenderingContext2D, text: string, maxW: number, start: number, font = DISPLAY, weight = '400') {
  let size = start
  do {
    ctx.font = `${weight} ${size}px ${font}`
    if (ctx.measureText(text).width <= maxW) break
    size -= 4
  } while (size > 28)
  return size
}

function shieldPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + w, y)
  ctx.lineTo(x + w, y + h * 0.56)
  ctx.bezierCurveTo(x + w, y + h * 0.8, x + w * 0.66, y + h * 0.93, x + w / 2, y + h)
  ctx.bezierCurveTo(x + w * 0.34, y + h * 0.93, x, y + h * 0.8, x, y + h * 0.56)
  ctx.closePath()
}

/** The interim crest (matches components/Logo.tsx), drawn on canvas. */
function crest(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  const C = { ink: '#F4F1EB', crest: tok('crest'), steel: tok('steel') }
  ctx.save()
  ctx.strokeStyle = C.steel
  ctx.lineWidth = s * 0.035
  ctx.beginPath(); ctx.moveTo(cx - s * 0.42, cy - s * 0.42); ctx.lineTo(cx + s * 0.42, cy + s * 0.46); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(cx + s * 0.42, cy - s * 0.42); ctx.lineTo(cx - s * 0.42, cy + s * 0.46); ctx.stroke()
  const w = s * 0.6, h = s * 0.86, x = cx - w / 2, y = cy - s * 0.34
  shieldPath(ctx, x, y, w, h); ctx.fillStyle = C.ink; ctx.fill()
  ctx.save(); shieldPath(ctx, x, y, w, h); ctx.clip(); ctx.fillStyle = C.crest; ctx.fillRect(cx, y, w / 2, h); ctx.restore()
  shieldPath(ctx, x, y, w, h); ctx.lineWidth = s * 0.03; ctx.strokeStyle = '#0A0909'; ctx.stroke()
  ctx.font = `400 ${s * 0.5}px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.fillStyle = '#0A0909'
  ctx.fillText('S', cx, cy + s * 0.22)
  ctx.restore()
}

let logoImg: HTMLImageElement | null | undefined
function loadLogo(): Promise<HTMLImageElement | null> {
  if (logoImg !== undefined || !gym.brand.logo) return Promise.resolve(logoImg ?? null)
  return new Promise((res) => {
    const i = new Image()
    i.onload = () => { logoImg = i; res(i) }
    i.onerror = () => { logoImg = null; res(null) }
    i.src = gym.brand.logo!
  })
}

/** Draws a 1080×1350 Instagram portrait poster in the Shield's poster style: red on black, loud. */
export async function drawPoster(canvas: HTMLCanvasElement, d: PosterData) {
  const W = 1080, H = 1350
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  await Promise.all([document.fonts.load(`400 100px "Anton"`), document.fonts.load(`700 40px "Archivo Variable"`)]).catch(() => undefined)
  const C = { base: '#0A0909', ink: '#F4F1EB', crest: tok('crest'), mute: '#A69F98', line: '#2E2A28' }

  ctx.fillStyle = C.base
  ctx.fillRect(0, 0, W, H)
  // faint brushed-steel lines
  ctx.fillStyle = 'rgba(255,255,255,0.025)'
  for (let x = 0; x < W; x += 3) ctx.fillRect(x, 0, 1, H)
  // red glow behind the crest
  const g = ctx.createRadialGradient(W / 2, 220, 10, W / 2, 220, 520)
  g.addColorStop(0, 'rgba(210,28,42,0.38)'); g.addColorStop(1, 'rgba(210,28,42,0)')
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 700)

  const logo = await loadLogo()
  if (logo) {
    const lw = 300, lh = lw * (logo.height / logo.width)
    ctx.drawImage(logo, W / 2 - lw / 2, 200 - lh / 2, lw, lh)
  } else crest(ctx, W / 2, 190, 230)
  ctx.textAlign = 'center'
  ctx.fillStyle = C.ink
  ctx.font = `400 46px ${DISPLAY}`
  ctx.fillText("SHIELD'S FITNESS CLUB", W / 2, 400)
  ctx.font = `700 22px ${SANS}`
  ctx.fillStyle = C.mute
  ctx.fillText(gym.area.toUpperCase().split('').join(' '), W / 2, 436)

  // title, centred, poster-loud
  const title = d.title.toUpperCase()
  const ts = fit(ctx, title, W - 120, 150)
  ctx.font = `400 ${ts}px ${DISPLAY}`
  ctx.fillStyle = C.crest
  ctx.fillText(title, W / 2, 580)
  ctx.font = `700 38px ${SANS}`
  ctx.fillStyle = C.ink
  ctx.fillText(d.line, W / 2, 640)

  // price rows
  const rows = d.prices.slice(0, 3)
  let y = 700
  const rh = rows.length > 2 ? 120 : 150
  rows.forEach((p, i) => {
    ctx.fillStyle = i === rows.length - 1 ? C.crest : '#1D1A19'
    ctx.fillRect(70, y, W - 140, rh - 16)
    ctx.textAlign = 'left'
    ctx.fillStyle = C.ink
    ctx.font = `400 ${rows.length > 2 ? 46 : 56}px ${DISPLAY}`
    ctx.fillText(p.label.toUpperCase(), 110, y + rh / 2 + 8)
    if (p.bonus) {
      ctx.font = `700 28px ${SANS}`
      ctx.fillText(`+ ${p.bonus} MONTH${p.bonus > 1 ? 'S' : ''} FREE`, 110, y + rh / 2 + 44)
    }
    ctx.textAlign = 'right'
    const pt = `₹${p.price.toLocaleString('en-IN')}`
    ctx.font = `400 ${rows.length > 2 ? 72 : 92}px ${DISPLAY}`
    ctx.fillText(pt, W - 110, y + rh / 2 + (rows.length > 2 ? 22 : 30))
    if (p.was && p.was > p.price) {
      const pw = ctx.measureText(pt).width
      ctx.font = `700 30px ${SANS}`
      ctx.fillStyle = 'rgba(244,241,235,0.7)'
      const wt = `₹${p.was.toLocaleString('en-IN')}`
      ctx.fillText(wt, W - 130 - pw, y + rh / 2 + 10)
      const ww = ctx.measureText(wt).width
      ctx.fillRect(W - 130 - pw - ww, y + rh / 2, ww, 3)
    }
    y += rh
  })

  ctx.textAlign = 'center'
  ctx.fillStyle = C.ink
  ctx.font = `700 30px ${SANS}`
  const perks = d.perks.slice(0, 2).join('  ·  ')
  if (perks) ctx.fillText(perks, W / 2, y + 40)
  ctx.fillStyle = C.mute
  ctx.font = `700 26px ${SANS}`
  ctx.fillText(`VALID TILL ${d.ends.toUpperCase()}${d.slotsLeft !== null ? `  ·  ONLY ${d.slotsLeft} SLOTS` : ''}  ·  + GST`, W / 2, y + 84)

  // footer band
  ctx.fillStyle = C.crest
  ctx.fillRect(0, H - 170, W, 170)
  ctx.fillStyle = '#fff'
  ctx.font = `400 54px ${DISPLAY}`
  ctx.fillText(gym.phones.map((p) => p.display.replace('+91 ', '')).join('  /  '), W / 2, H - 96)
  ctx.font = `700 24px ${SANS}`
  ctx.fillText(`${gym.address.landmark.toUpperCase()}, ${gym.area.toUpperCase()}  ·  @${gym.instagram.handle.toUpperCase()}`, W / 2, H - 46)
  ctx.textAlign = 'left'
}
