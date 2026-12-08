import { Canvas, text, glowDot } from '../../kit/Canvas'
import type { SceneProps } from '../../kit/types'
import { drawMap, mapProj, arcPts, strokePath, pathAt, node, zone, traffic, type Kind } from '../cloud'

const PAIRS: [[number, number], [number, number]][] = [
  [[37.4, -79.4], [37.8, -122.4]],
  [[53.3, -6.3], [52.4, 4.9]],
  [[1.3, 103.8], [22.3, 114.2]],
  [[18.6, 73.9], [13.1, 80.3]],
  [[-33.9, 151.2], [-37.8, 145]],
  [[-23.5, -46.6], [29.4, -98.5]],
]
const RES: [Kind, string][] = [['globe', 'web app'], ['fn', 'function'], ['db', 'SQL DB'], ['bucket', 'storage'], ['queue', 'queue'], ['key', 'Key Vault']]

/** Region pairs pulse on the map while a template deploys a resource group, resource by resource, on a loop. */
export default function Hero(_: SceneProps) {
  return (
    <Canvas
      height={330}
      label="Animated map of paired cloud regions next to a template deploying resources into a resource group"
      draw={({ ctx, w, h, t, p }) => {
        const mw = w * 0.5
        drawMap(ctx, p, 6, 20, mw, h - 50)
        const { P } = mapProj(6, 20, mw, h - 50)
        PAIRS.forEach(([a, b], i) => {
          const pa = P({ name: '', lat: a[0], lon: a[1] })
          const pb = P({ name: '', lat: b[0], lon: b[1] })
          const pts = arcPts(pa, pb, 0.4, 14)
          strokePath(ctx, pts, p.accent2, 1.6, 0.7)
          const [x, y] = pathAt(pts, (t * 0.5 + i * 0.17) % 1)
          glowDot(ctx, x, y, 2.5, p.accent2)
          for (const q of [pa, pb]) {
            ctx.fillStyle = p.accent
            ctx.beginPath()
            ctx.arc(q[0], q[1], 4, 0, Math.PI * 2)
            ctx.fill()
          }
        })
        const ax = mw + 24
        const aw = w - ax - 10
        const cyc = 9
        const c = t % cyc
        node(ctx, p, ax + 50, 60, 'project', 'main.bicep', { w: 96, h: 54, color: p.accent2 })
        node(ctx, p, ax + 50, 170, 'gear', 'Resource Manager', { w: 120, h: 54, color: p.accent })
        traffic(ctx, ax + 50, 88, ax + 50, 142, t, p.accent2, 1.5, 0.8)
        zone(ctx, p, ax + 130, 30, aw - 140, h - 60, 'resource group: rg-shop-prod', p.accent)
        const cols = 2
        const cw = (aw - 160) / cols
        RES.forEach(([k, n], i) => {
          const appear = c > 0.6 + i * 0.7
          if (!appear || c > cyc - 0.6) return
          const x = ax + 145 + (i % cols) * cw + cw / 2
          const y = 72 + Math.floor(i / cols) * 80
          node(ctx, p, x, y, k, n, { w: Math.min(120, cw - 14), h: 52, glow: c < 1.2 + i * 0.7 })
        })
        traffic(ctx, ax + 110, 170, ax + 145, 170, t, p.accent, 2, 0.9)
        text(ctx, c < 5 ? 'deploying…' : 'deployment succeeded ✓', ax + 50, 230, c < 5 ? p.warn : p.good, 11, 'center', 700)
      }}
    />
  )
}
