import { useEffect, useRef, useState } from 'react'
import { ArrowLeftRight } from 'lucide-react'
import { Canvas, rrect, text, mono, glowDot } from '../../kit/Canvas'
import { Slider, Button, Segmented } from '../../kit/controls'
import { useStepClock, phase } from '../../kit/anim'
import type { SceneProps } from '../../kit/types'
import { node, zone, traffic, icon } from '../cloud'

const MODES = ['plan', 'scale', 'slots', 'swap', 'queue', 'bindings'] as const
const SKUS = [
  { name: 'B1', cores: 1, mem: 1.75, price: 0.075 },
  { name: 'P0v3', cores: 1, mem: 4, price: 0.123 },
  { name: 'P1v3', cores: 2, mem: 8, price: 0.246 },
  { name: 'P2v3', cores: 4, mem: 16, price: 0.492 },
  { name: 'P3v3', cores: 8, mem: 32, price: 0.984 },
]

export default function AppService({ step }: SceneProps) {
  const clock = useStepClock(step)
  const mode = MODES[step] ?? 'plan'
  const [sku, setSku] = useState(2)
  const [count, setCount] = useState(2)
  const [swapped, setSwapped] = useState(false)
  const [rate, setRate] = useState(40)
  const sim = useRef({ key: '', q: 0, inst: 1, hist: [] as { q: number; n: number }[], last: 0, acc: 0 })
  useEffect(() => {
    setSwapped(false)
    setRate(80)
    if (mode !== 'swap') return
    const id = setTimeout(() => { setSwapped(true); clock.restart() }, 2500)
    return () => clearTimeout(id)
  }, [mode])
  const S = SKUS[sku]

  return (
    <div>
      <Canvas
        height={420}
        deps={[mode, sku, count, swapped, rate]}
        label="App Service plans, deployment slots and a swap, and Azure Functions scaling with a queue"
        draw={({ ctx, w, h, t, dt, p }) => {
          const lt = clock.local(t)
          if (mode === 'plan' || mode === 'scale') {
            const n = mode === 'plan' ? 2 : count
            const big = mode === 'plan' ? 0.5 : (Math.log2(S.cores) + 1) / 4
            zone(ctx, p, 20, 26, w - 40, h - 84, `App Service plan “plan-web” (${mode === 'plan' ? 'P1v3' : S.name}): the machines your apps run on`, p.accent)
            const iw = Math.min(220, (w - 80) / n - 14) * (0.6 + 0.4 * big)
            const ih = 120 + 140 * big
            const apps = ['shop', 'admin', 'api']
            for (let i = 0; i < n; i++) {
              const a = mode === 'plan' ? phase(lt, i * 0.4, i * 0.4 + 0.5) : 1
              const x = 40 + i * ((w - 80) / n) + ((w - 80) / n - iw) / 2
              const y = 60 + (h - 140 - ih) / 2
              ctx.globalAlpha = a
              ctx.fillStyle = p.surface2
              rrect(ctx, x, y, iw, ih, 10)
              ctx.fill()
              icon(ctx, 'vm', x + 18, y + 18, 16, p.muted)
              text(ctx, `instance ${i + 1}`, x + 32, y + 18, p.text, 10.5, 'left', 700)
              apps.forEach((ap, k) => {
                const ay = y + 40 + k * ((ih - 50) / 3)
                ctx.fillStyle = [p.c1, p.c2, p.c4][k]
                ctx.globalAlpha = a * 0.85
                rrect(ctx, x + 10, ay, iw - 20, (ih - 50) / 3 - 6, 6)
                ctx.fill()
                ctx.globalAlpha = a
                text(ctx, `${ap}.azurewebsites.net`, x + iw / 2, ay + ((ih - 50) / 3 - 6) / 2, '#fff', 9.5, 'center', 700)
              })
              ctx.globalAlpha = 1
            }
            if (mode === 'plan') text(ctx, 'Every app in a plan runs on every instance of the plan, and you pay for the plan, not per app.', w / 2, h - 24, p.muted, 11.5)
            else {
              mono(ctx, `${n} × ${S.name} (${S.cores} vCPU, ${S.mem} GB) ≈ $${(n * S.price).toFixed(2)}/hour`, w / 2, h - 38, p.text, 12)
              text(ctx, 'Scale UP: bigger machines (pick a SKU). Scale OUT: more machines (instance count).', w / 2, h - 18, p.muted, 11)
            }
            return
          }
          if (mode === 'slots' || mode === 'swap') {
            const cy = h / 2 - 10
            node(ctx, p, 70, cy, 'user', 'customers', { w: 100, color: p.muted })
            const prodY = 110
            const stgY = h - 120
            const sw = mode === 'swap' && swapped && lt > 0.6
            zone(ctx, p, w * 0.32, prodY - 60, w * 0.6, 120, 'production slot: shop.azurewebsites.net', p.good)
            zone(ctx, p, w * 0.32, stgY - 60, w * 0.6, 120, 'staging slot: shop-staging.azurewebsites.net', p.warn)
            const prodVer = sw ? 'v2' : 'v1'
            const stgVer = mode === 'slots' ? (lt > 1.5 ? 'v2' : 'deploying v2…') : sw ? 'v1 (kept for rollback)' : 'v2 (warmed up)'
            const sx = w * 0.62
            // swap animation: the two boxes trade places
            const f = mode === 'swap' && swapped ? phase(lt, 0, 0.6) : 0
            node(ctx, p, sx, prodY, 'globe', `shop ${prodVer}`, { w: 170, h: 64, color: p.good, glow: sw && lt < 2 })
            node(ctx, p, sx, stgY, 'globe', `shop ${stgVer}`, { w: 200, h: 64, color: p.warn })
            if (mode === 'swap' && swapped && lt < 0.6) {
              ctx.strokeStyle = p.accent2
              ctx.lineWidth = 3
              ctx.beginPath()
              ctx.arc(sx + 140, (prodY + stgY) / 2, (stgY - prodY) / 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f)
              ctx.stroke()
              text(ctx, 'swapping…', sx + 200, (prodY + stgY) / 2, p.accent2, 11, 'left', 700)
            }
            traffic(ctx, 120, cy, sx - 86, prodY, lt, p.accent, 2.5, 0.8)
            if (mode === 'slots' && lt > 1.5) {
              traffic(ctx, w * 0.36, stgY + 40, sx - 100, stgY, lt, p.warn, 1, 0.6, false)
              text(ctx, 'warm-up requests + tests', w * 0.36, stgY + 48, p.warn, 10, 'left', 650)
            }
            const msg = mode === 'slots' ? 'Deploy the new version to a staging slot. Customers still use v1 while you test v2.' : sw ? 'Swap done: v2 is live with no downtime and no cold start. Swap again to roll back instantly.' : 'Ready to swap: the routing changes, not the servers.'
            text(ctx, msg, w / 2, h - 16, sw ? p.good : p.muted, 11.5, 'center', 700)
            return
          }
          if (mode === 'queue') {
            // Functions on a consumption / flex plan: queue backlog drives the instance count
            const s = sim.current
            if (s.key !== mode) {
              s.key = mode
              s.q = 0
              s.inst = 1
              s.hist = []
              s.last = lt
              s.acc = 0
            }
            const per = 8 // messages per second one instance can process
            const wave = rate * (0.4 + 0.6 * Math.max(0, Math.sin(lt * 0.35)))
            s.q = Math.max(0, s.q + (wave - s.inst * per) * dt)
            s.acc += dt
            if (s.acc > 0.6) {
              s.acc = 0
              const want = Math.max(1, Math.min(30, Math.ceil(s.q / 15)))
              if (want > s.inst) s.inst++
              else if (want < s.inst && s.q < 5) s.inst--
              s.hist.push({ q: s.q, n: s.inst })
              if (s.hist.length > 120) s.hist.shift()
            }
            const qx = 40
            const qy = 60
            text(ctx, `queue: ${Math.round(s.q)} messages waiting`, qx, 36, p.warn, 12, 'left', 700)
            const shown = Math.min(60, Math.round(s.q))
            for (let i = 0; i < shown; i++) {
              ctx.fillStyle = p.warn
              ctx.globalAlpha = 0.8
              rrect(ctx, qx + (i % 30) * 14, qy + Math.floor(i / 30) * 16, 11, 12, 2)
              ctx.fill()
            }
            ctx.globalAlpha = 1
            text(ctx, `function instances: ${s.inst}`, qx, 120, p.accent2, 12, 'left', 700)
            for (let i = 0; i < s.inst; i++) {
              icon(ctx, 'fn', qx + 10 + (i % 20) * 22, 146 + Math.floor(i / 20) * 26, 16, p.accent2)
              glowDot(ctx, qx + 18 + (i % 20) * 22, 140 + Math.floor(i / 20) * 26, 1.8, p.good)
            }
            // chart
            const L = 40
            const R = w - 20
            const T = 200
            const B = h - 40
            ctx.strokeStyle = p.axis
            ctx.beginPath()
            ctx.moveTo(L, T)
            ctx.lineTo(L, B)
            ctx.lineTo(R, B)
            ctx.stroke()
            const maxQ = Math.max(50, ...s.hist.map((x) => x.q))
            const plot = (fn: (x: { q: number; n: number }) => number, c: string) => {
              ctx.strokeStyle = c
              ctx.lineWidth = 2
              ctx.beginPath()
              s.hist.forEach((x, i) => {
                const px = L + (i / 120) * (R - L)
                const py = B - fn(x) * (B - T)
                if (i) ctx.lineTo(px, py)
                else ctx.moveTo(px, py)
              })
              ctx.stroke()
            }
            plot((x) => x.q / maxQ, p.warn)
            plot((x) => x.n / 30, p.accent2)
            text(ctx, 'queue length', R - 4, T + 6, p.warn, 10.5, 'right', 650)
            text(ctx, 'instances', R - 4, T + 22, p.accent2, 10.5, 'right', 650)
            mono(ctx, `incoming now ≈ ${Math.round(wave)} msg/s; each instance handles ~${per} msg/s`, w / 2, h - 14, p.muted, 10.5)
            return
          }
          // triggers and bindings
          const cy = h / 2 - 10
          const fx = w / 2
          ctx.fillStyle = p.surface
          ctx.strokeStyle = p.accent2
          ctx.lineWidth = 2
          rrect(ctx, fx - 120, cy - 110, 240, 220, 14)
          ctx.fill()
          ctx.stroke()
          icon(ctx, 'fn', fx, cy - 80, 26, p.accent2)
          text(ctx, 'function: ProcessOrder', fx, cy - 50, p.text, 12, 'center', 700)
          const code = ['[Function("ProcessOrder")]', 'trigger: HTTP POST /orders', 'input:  Cosmos DB customer', 'output: queue "emails"', 'output: blob receipts/{id}.pdf']
          code.forEach((c, i) => mono(ctx, c, fx, cy - 22 + i * 20, i === 1 ? p.accent : i === 2 ? p.c4 : i > 2 ? p.good : p.muted, 10))
          node(ctx, p, 90, cy, 'globe', 'HTTP request', { w: 120, color: p.accent, sub: 'trigger' })
          node(ctx, p, fx, 46, 'db', 'Cosmos DB', { w: 120, h: 54, color: p.c4, sub: 'input binding' })
          node(ctx, p, w - 90, cy - 70, 'queue', 'emails queue', { w: 130, color: p.good, sub: 'output binding' })
          node(ctx, p, w - 90, cy + 70, 'bucket', 'receipts blob', { w: 130, color: p.good, sub: 'output binding' })
          traffic(ctx, 150, cy, fx - 122, cy, lt, p.accent, 1.2, 0.7)
          traffic(ctx, fx, 73, fx, cy - 112, lt, p.c4, 1, 0.7)
          traffic(ctx, fx + 122, cy - 20, w - 155, cy - 70, lt, p.good, 1, 0.7)
          traffic(ctx, fx + 122, cy + 20, w - 155, cy + 70, lt + 0.3, p.good, 1, 0.7)
          text(ctx, 'Bindings connect data in and out declaratively: no SDK plumbing in your code.', w / 2, h - 16, p.muted, 11.5)
        }}
      />
      {mode === 'scale' && (
        <div className="grid items-center gap-x-6 gap-y-3 border-t border-line px-4 py-4 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 text-sm text-muted">Scale up: machine size</div>
            <Segmented size="sm" options={SKUS.map((x, i) => ({ value: String(i), label: x.name }))} value={String(sku)} onChange={(v) => setSku(Number(v))} />
          </div>
          <Slider label="Scale out: instance count" value={count} min={1} max={6} step={1} onChange={setCount} />
        </div>
      )}
      {mode === 'swap' && (
        <div className="border-t border-line px-4 py-3">
          <Button onClick={() => { setSwapped((v) => !v); clock.restart() }}><ArrowLeftRight size={15} /> {swapped ? 'Swap back (roll back)' : 'Swap staging ↔ production'}</Button>
        </div>
      )}
      {mode === 'queue' && (
        <div className="border-t border-line px-4 py-4">
          <Slider label="Peak incoming messages" value={rate} min={5} max={200} step={5} onChange={setRate} unit="msg/s" />
        </div>
      )}
    </div>
  )
}
