import type { Palette } from '../kit/theme'
import { rrect, text, glowDot } from '../kit/Canvas'

/** Generic architecture glyphs, drawn with plain shapes (no product logos). */
export type Kind =
  | 'user' | 'lb' | 'vm' | 'container' | 'fn' | 'db' | 'bucket' | 'queue' | 'globe' | 'lock' | 'key' | 'shield'
  | 'chart' | 'cpu' | 'gear' | 'folder' | 'building' | 'project' | 'cache' | 'disk' | 'brain' | 'table'

export function icon(ctx: CanvasRenderingContext2D, kind: Kind, x: number, y: number, s: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = Math.max(1.4, s * 0.09)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const r = s / 2
  const line = (pts: [number, number][], close = false) => {
    ctx.beginPath()
    pts.forEach(([a, b], i) => (i ? ctx.lineTo(a * r, b * r) : ctx.moveTo(a * r, b * r)))
    if (close) ctx.closePath()
    ctx.stroke()
  }
  switch (kind) {
    case 'user':
      ctx.beginPath()
      ctx.arc(0, -r * 0.4, r * 0.32, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(0, r * 0.75, r * 0.62, Math.PI * 1.08, Math.PI * 1.92)
      ctx.stroke()
      break
    case 'lb':
      line([[0, -0.9], [0.9, 0], [0, 0.9], [-0.9, 0]], true)
      line([[-0.4, 0], [0.4, 0]])
      line([[0.15, -0.25], [0.4, 0], [0.15, 0.25]])
      break
    case 'vm':
      ctx.strokeRect(-r * 0.85, -r * 0.75, r * 1.7, r * 1.1)
      line([[-0.4, 0.7], [0.4, 0.7]])
      line([[0, 0.35], [0, 0.7]])
      line([[-0.55, -0.4], [0.2, -0.4]])
      line([[-0.55, -0.1], [0, -0.1]])
      break
    case 'container':
      line([[0, -0.85], [0.8, -0.45], [0.8, 0.45], [0, 0.85], [-0.8, 0.45], [-0.8, -0.45]], true)
      line([[-0.8, -0.45], [0, -0.05], [0.8, -0.45]])
      line([[0, -0.05], [0, 0.85]])
      break
    case 'fn':
      line([[0.15, -0.9], [-0.45, 0.1], [0.05, 0.1], [-0.15, 0.9], [0.5, -0.15], [0, -0.15], [0.15, -0.9]], true)
      break
    case 'db':
    case 'disk':
      ctx.beginPath()
      ctx.ellipse(0, -r * 0.55, r * 0.75, r * 0.25, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-r * 0.75, -r * 0.55)
      ctx.lineTo(-r * 0.75, r * 0.55)
      ctx.ellipse(0, r * 0.55, r * 0.75, r * 0.25, 0, Math.PI, 0, true)
      ctx.lineTo(r * 0.75, -r * 0.55)
      ctx.stroke()
      if (kind === 'db') {
        ctx.beginPath()
        ctx.ellipse(0, 0, r * 0.75, r * 0.25, 0, 0, Math.PI)
        ctx.stroke()
      }
      break
    case 'bucket':
      line([[-0.8, -0.55], [0.8, -0.55], [0.55, 0.85], [-0.55, 0.85]], true)
      ctx.beginPath()
      ctx.ellipse(0, -r * 0.55, r * 0.8, r * 0.2, 0, 0, Math.PI * 2)
      ctx.stroke()
      break
    case 'queue':
      for (let i = 0; i < 3; i++) ctx.strokeRect(-r * 0.85 + i * r * 0.6, -r * 0.35, r * 0.45, r * 0.7)
      break
    case 'globe':
      ctx.beginPath()
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(0, 0, r * 0.38, r * 0.85, 0, 0, Math.PI * 2)
      ctx.stroke()
      line([[-0.85, 0], [0.85, 0]])
      break
    case 'lock':
      ctx.strokeRect(-r * 0.65, -r * 0.1, r * 1.3, r * 0.95)
      ctx.beginPath()
      ctx.arc(0, -r * 0.1, r * 0.42, Math.PI, 0)
      ctx.stroke()
      break
    case 'key':
      ctx.beginPath()
      ctx.arc(-r * 0.4, 0, r * 0.35, 0, Math.PI * 2)
      ctx.stroke()
      line([[-0.05, 0], [0.85, 0], [0.85, 0.3]])
      line([[0.55, 0], [0.55, 0.25]])
      break
    case 'shield':
      line([[0, -0.9], [0.75, -0.55], [0.6, 0.35], [0, 0.9], [-0.6, 0.35], [-0.75, -0.55]], true)
      line([[-0.3, 0], [-0.05, 0.28], [0.35, -0.25]])
      break
    case 'chart':
      line([[-0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]])
      line([[-0.6, 0.4], [-0.15, -0.1], [0.2, 0.2], [0.7, -0.55]])
      break
    case 'cpu':
      ctx.strokeRect(-r * 0.55, -r * 0.55, r * 1.1, r * 1.1)
      for (let i = -1; i <= 1; i++) {
        line([[i * 0.3, -0.55], [i * 0.3, -0.85]])
        line([[i * 0.3, 0.55], [i * 0.3, 0.85]])
        line([[-0.55, i * 0.3], [-0.85, i * 0.3]])
        line([[0.55, i * 0.3], [0.85, i * 0.3]])
      }
      break
    case 'gear':
      ctx.beginPath()
      ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2)
      ctx.stroke()
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        line([[Math.cos(a) * 0.55, Math.sin(a) * 0.55], [Math.cos(a) * 0.85, Math.sin(a) * 0.85]])
      }
      ctx.beginPath()
      ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2)
      ctx.stroke()
      break
    case 'folder':
      line([[-0.85, -0.6], [-0.3, -0.6], [-0.15, -0.4], [0.85, -0.4], [0.85, 0.7], [-0.85, 0.7]], true)
      break
    case 'building':
      ctx.strokeRect(-r * 0.6, -r * 0.85, r * 1.2, r * 1.7)
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) ctx.fillRect(-r * 0.35 + j * r * 0.45, -r * 0.6 + i * r * 0.42, r * 0.22, r * 0.2)
      break
    case 'project':
      ctx.strokeRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6)
      line([[-0.8, -0.4], [0.8, -0.4]])
      ctx.fillRect(-r * 0.6, -r * 0.7, r * 0.2, r * 0.18)
      break
    case 'cache':
      ctx.beginPath()
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2)
      ctx.stroke()
      line([[0, -0.5], [0, 0], [0.4, 0.25]])
      break
    case 'brain':
      ctx.beginPath()
      ctx.arc(-r * 0.3, -r * 0.15, r * 0.5, Math.PI * 0.6, Math.PI * 1.9)
      ctx.arc(r * 0.3, -r * 0.15, r * 0.5, Math.PI * 1.1, Math.PI * 0.4)
      ctx.closePath()
      ctx.stroke()
      line([[0, -0.6], [0, 0.6]])
      break
    case 'table':
      ctx.strokeRect(-r * 0.85, -r * 0.7, r * 1.7, r * 1.4)
      line([[-0.85, -0.25], [0.85, -0.25]])
      line([[-0.85, 0.2], [0.85, 0.2]])
      line([[-0.25, -0.7], [-0.25, 0.7]])
      break
  }
  ctx.restore()
}

export interface NodeOpts {
  w?: number
  h?: number
  color?: string
  sub?: string
  dim?: boolean
  bad?: boolean
  glow?: boolean
  fill?: string
}

/** A rounded card with an icon and a label. (x, y) is the centre. */
export function node(ctx: CanvasRenderingContext2D, p: Palette, x: number, y: number, kind: Kind, label: string, o: NodeOpts = {}) {
  const w = o.w ?? 96
  const h = o.h ?? 64
  const c = o.bad ? p.bad : o.color ?? p.accent
  ctx.save()
  ctx.globalAlpha = o.dim ? 0.35 : 1
  if (o.glow) {
    ctx.shadowColor = c
    ctx.shadowBlur = 18
  }
  ctx.fillStyle = o.fill ?? p.surface
  ctx.strokeStyle = c
  ctx.lineWidth = 1.6
  rrect(ctx, x - w / 2, y - h / 2, w, h, 10)
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.stroke()
  const iconS = Math.min(24, h * 0.38)
  icon(ctx, kind, x, y - h / 2 + 8 + iconS / 2, iconS, c)
  text(ctx, label, x, y + h / 2 - (o.sub ? 20 : 12), p.text, 10.5, 'center', 650)
  if (o.sub) text(ctx, o.sub, x, y + h / 2 - 8, p.muted, 9.5)
  if (o.bad) {
    ctx.strokeStyle = p.bad
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(x - w / 2 + 6, y - h / 2 + 6)
    ctx.lineTo(x + w / 2 - 6, y + h / 2 - 6)
    ctx.stroke()
  }
  ctx.restore()
}

/** A labelled dashed container (region, zone, VPC, cluster…). */
export function zone(ctx: CanvasRenderingContext2D, p: Palette, x: number, y: number, w: number, h: number, label: string, color?: string, opts: { dashed?: boolean; fill?: string; bad?: boolean } = {}) {
  ctx.save()
  const c = opts.bad ? p.bad : color ?? p.border
  ctx.fillStyle = opts.fill ?? (opts.bad ? 'rgba(239,68,68,0.08)' : 'transparent')
  ctx.strokeStyle = c
  ctx.lineWidth = 1.3
  if (opts.dashed !== false) ctx.setLineDash([5, 5])
  rrect(ctx, x, y, w, h, 12)
  ctx.fill()
  ctx.stroke()
  ctx.setLineDash([])
  ctx.font = '650 10.5px Inter, system-ui, sans-serif'
  const tw = ctx.measureText(label).width
  ctx.fillStyle = p.surface
  ctx.fillRect(x + 10, y - 7, tw + 10, 14)
  text(ctx, label, x + 15, y, c === p.border ? p.muted : c, 10.5, 'left', 650)
  ctx.restore()
}

/** Dots travelling along a straight edge: `rate` dots per second, `speed` edge-lengths per second. */
export function traffic(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, t: number, color: string, rate = 2, speed = 0.8, line = true, r = 3) {
  if (line) {
    ctx.strokeStyle = color
    ctx.globalAlpha = 0.3
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
    ctx.globalAlpha = 1
  }
  if (rate <= 0) return
  const n = Math.max(1, Math.ceil(rate / speed))
  for (let i = 0; i < n; i++) {
    const f = (t * speed + i / n) % 1
    glowDot(ctx, x1 + (x2 - x1) * f, y1 + (y2 - y1) * f, r, color)
  }
}

/** A point moving along a path made of points, f in 0..1. */
export function pathAt(pts: [number, number][], f: number): [number, number] {
  const lens: number[] = []
  let total = 0
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    lens.push(l)
    total += l
  }
  let d = Math.max(0, Math.min(1, f)) * total
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i]) {
      const k = lens[i] ? d / lens[i] : 0
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]
    }
    d -= lens[i]
  }
  return pts[pts.length - 1]
}

/** A small gauge bar, value 0..1. */
export function bar(ctx: CanvasRenderingContext2D, p: Palette, x: number, y: number, w: number, v: number, color?: string, h = 6) {
  ctx.fillStyle = p.surface2
  rrect(ctx, x, y, w, h, h / 2)
  ctx.fill()
  const c = color ?? (v > 0.85 ? p.bad : v > 0.65 ? p.warn : p.good)
  ctx.fillStyle = c
  rrect(ctx, x, y, Math.max(h, w * Math.min(1, v)), h, h / 2)
  ctx.fill()
}

// ---------- world map ----------
export type Place = { name: string; lat: number; lon: number }
export const LAND: [number, number][][] = [
  [[-168, 66], [-140, 70], [-95, 72], [-62, 60], [-55, 50], [-70, 43], [-81, 31], [-81, 25], [-97, 26], [-97, 19], [-87, 15], [-78, 8], [-90, 14], [-105, 20], [-117, 32], [-124, 40], [-124, 48], [-135, 57], [-150, 60], [-165, 60]],
  [[-80, 10], [-62, 11], [-50, 0], [-35, -6], [-39, -15], [-48, -26], [-58, -38], [-65, -55], [-74, -50], [-72, -30], [-71, -18], [-81, -5]],
  [[-10, 36], [-9, 43], [-2, 48], [-5, 58], [5, 61], [10, 70], [30, 71], [40, 66], [60, 70], [100, 77], [140, 72], [180, 68], [170, 60], [142, 52], [135, 43], [122, 38], [121, 30], [110, 20], [105, 10], [100, 14], [92, 22], [80, 15], [77, 8], [72, 20], [57, 25], [50, 30], [35, 32], [27, 40], [15, 38], [3, 42]],
  [[-17, 21], [-16, 12], [-8, 4], [8, 4], [10, -2], [13, -12], [12, -18], [18, -34], [26, -34], [33, -26], [40, -15], [40, -3], [51, 12], [43, 12], [33, 28], [20, 32], [10, 37], [-6, 35]],
  [[114, -22], [122, -18], [130, -12], [137, -12], [142, -11], [146, -19], [153, -26], [150, -37], [140, -38], [131, -31], [115, -34]],
]

export function mapProj(x0: number, y0: number, w: number, h: number) {
  const X = (lon: number) => x0 + ((lon + 180) / 360) * w
  const Y = (la: number) => y0 + ((80 - la) / 140) * h
  return { X, Y, P: (c: Place): [number, number] => [X(c.lon), Y(c.lat)] }
}

export function drawMap(ctx: CanvasRenderingContext2D, p: Palette, x0: number, y0: number, w: number, h: number) {
  const { X, Y } = mapProj(x0, y0, w, h)
  ctx.strokeStyle = p.grid
  ctx.lineWidth = 1
  for (let lon = -180; lon <= 180; lon += 30) {
    ctx.beginPath()
    ctx.moveTo(X(lon), Y(80))
    ctx.lineTo(X(lon), Y(-60))
    ctx.stroke()
  }
  for (let la = -60; la <= 80; la += 20) {
    ctx.beginPath()
    ctx.moveTo(X(-180), Y(la))
    ctx.lineTo(X(180), Y(la))
    ctx.stroke()
  }
  ctx.fillStyle = p.surface2
  ctx.strokeStyle = p.border
  for (const poly of LAND) {
    ctx.beginPath()
    poly.forEach(([lo, la], i) => (i ? ctx.lineTo(X(lo), Y(la)) : ctx.moveTo(X(lo), Y(la))))
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
}

export function km(a: Place, b: Place) {
  const r = Math.PI / 180
  const d = Math.sin(a.lat * r) * Math.sin(b.lat * r) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.cos((a.lon - b.lon) * r)
  return 6371 * Math.acos(Math.min(1, Math.max(-1, d)))
}
/** Round-trip time over fibre: ~200 km per ms, routes ~1.4× longer than great circles, plus a few ms. */
export const rttMs = (a: Place, b: Place) => Math.round(((km(a, b) * 1.4) / 200) * 2 + 3)

/** A curved arc between two points (for long-distance links on a map). */
export function arcPts(a: [number, number], b: [number, number], bend = 0.18, n = 24): [number, number][] {
  const mx = (a[0] + b[0]) / 2
  const my = (a[1] + b[1]) / 2 - Math.hypot(b[0] - a[0], b[1] - a[1]) * bend
  const out: [number, number][] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    out.push([(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * mx + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * my + t * t * b[1]])
  }
  return out
}

export function strokePath(ctx: CanvasRenderingContext2D, pts: [number, number][], color: string, width = 1.5, alpha = 1, dash?: number[]) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.globalAlpha = alpha
  if (dash) ctx.setLineDash(dash)
  ctx.beginPath()
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.stroke()
  ctx.restore()
}
