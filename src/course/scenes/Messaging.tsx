import { useRef } from 'react'
import { Canvas, rrect, text, mono, glowDot } from '../../kit/Canvas'
import { useStepClock } from '../../kit/anim'
import type { SceneProps } from '../../kit/types'
import { node, zone, traffic, icon } from '../cloud'

const MODES = ['queue', 'competing', 'deadletter', 'topic', 'eventgrid', 'eventhubs'] as const
type Msg = { id: number; st: 'in' | 'queued' | 'locked' | 'done' | 'dlq'; t0: number; cons: number; tries: number; poison: boolean; region: 'EU' | 'US' }

export default function Messaging({ step }: SceneProps) {
  const clock = useStepClock(step)
  const mode = MODES[step] ?? 'queue'
  const sim = useRef({ key: '', msgs: [] as Msg[], next: 0, lastGen: -9, busy: [0, 0, 0] as number[], processed: [0, 0, 0] })

  return (
    <div>
      <Canvas
        height={420}
        label="Messages flowing through a queue, a topic with subscriptions, an event router and a partitioned event stream"
        draw={({ ctx, w, h, t, p }) => {
          const lt = clock.local(t)
          if (mode === 'queue' || mode === 'competing' || mode === 'deadletter') {
            const s = sim.current
            if (s.key !== mode) {
              s.key = mode
              s.msgs = []
              s.next = 0
              s.lastGen = lt - 9
              s.busy = [0, 0, 0]
              s.processed = [0, 0, 0]
            }
            const nCons = mode === 'competing' ? 3 : 1
            const gap = mode === 'competing' ? 0.35 : mode === 'queue' ? 0.8 : 1.1
            const PROC = mode === 'competing' ? 1.2 : 1.0
            if (lt - s.lastGen > gap && s.msgs.filter((m) => m.st === 'queued' || m.st === 'in').length < 9) {
              s.lastGen = lt
              s.msgs.push({ id: s.next, st: 'in', t0: lt, cons: -1, tries: 0, poison: mode === 'deadletter' && s.next % 4 === 2, region: 'EU' })
              s.next++
            }
            s.msgs.forEach((m) => {
              if (m.st === 'in' && lt - m.t0 > 0.6) {
                m.st = 'queued'
                m.t0 = lt
              }
              if (m.st === 'locked' && lt - m.t0 > PROC) {
                if (m.poison) {
                  m.tries++
                  s.busy[m.cons] = 0
                  if (m.tries >= 3) {
                    m.st = 'dlq'
                    m.t0 = lt
                  } else {
                    m.st = 'queued'
                    m.t0 = lt - 100 // back to the front
                  }
                } else {
                  m.st = 'done'
                  m.t0 = lt
                  s.busy[m.cons] = 0
                  s.processed[m.cons]++
                }
              }
            })
            for (let c = 0; c < nCons; c++) {
              if (s.busy[c]) continue
              const next = s.msgs.filter((m) => m.st === 'queued').sort((a, b) => a.t0 - b.t0)[0]
              if (next) {
                next.st = 'locked'
                next.t0 = lt
                next.cons = c
                s.busy[c] = 1
              }
            }
            s.msgs = s.msgs.filter((m) => !(m.st === 'done' && lt - m.t0 > 0.6))
            // draw
            const qx = w * 0.3
            const qw = w * 0.34
            const cy = h / 2 - 20
            node(ctx, p, 70, cy, 'fn', 'order API', { w: 110, sub: 'producer', color: p.muted })
            zone(ctx, p, qx, cy - 50, qw, 100, 'Service Bus queue: orders', p.warn, { dashed: false })
            const queued = s.msgs.filter((m) => m.st === 'queued').sort((a, b) => a.t0 - b.t0)
            const consX = w - 90
            const consY = (c: number) => (nCons === 1 ? cy : cy - 120 + c * 120)
            s.msgs.forEach((m) => {
              let x = 0
              let y = cy
              let col = m.poison ? p.bad : p.accent
              if (m.st === 'in') {
                const f = (lt - m.t0) / 0.6
                x = 125 + (qx + qw - 30 - 125) * f
              } else if (m.st === 'queued') {
                const k = queued.indexOf(m)
                x = qx + qw - 30 - k * 26
              } else if (m.st === 'locked') {
                x = consX - 80
                y = consY(m.cons)
                col = p.warn
              } else if (m.st === 'done') {
                const f = (lt - m.t0) / 0.6
                x = consX - 80 + 60 * f
                y = consY(m.cons) - 30 * f
                col = p.good
                ctx.globalAlpha = 1 - f
              } else if (m.st === 'dlq') {
                const f = Math.min(1, (lt - m.t0) / 0.6)
                const k = s.msgs.filter((q) => q.st === 'dlq').indexOf(m)
                x = qx + 20 + k * 26
                y = cy + 50 + (110 - 50) * f
              }
              if (x < qx - 20 && m.st === 'queued') return
              ctx.fillStyle = col
              rrect(ctx, x - 10, y - 9, 20, 18, 4)
              ctx.fill()
              text(ctx, String(m.id), x, y, '#fff', 9, 'center', 700)
              if (m.st === 'locked') text(ctx, m.poison ? `try ${m.tries + 1}/3` : 'locked', x, y - 16, p.warn, 9.5, 'center', 650)
              ctx.globalAlpha = 1
            })
            for (let c = 0; c < nCons; c++) {
              node(ctx, p, consX, consY(c), 'cpu', `worker ${c + 1}`, { w: 110, sub: `${s.processed[c]} completed`, color: p.accent2 })
              traffic(ctx, qx + qw, cy, consX - 56, consY(c), lt + c * 0.3, p.accent2, 0, 0.6)
            }
            if (mode === 'deadletter') {
              zone(ctx, p, qx, cy + 82, qw, 56, 'dead-letter queue: orders/$deadletterqueue', p.bad, { dashed: false })
            }
            const msg = mode === 'queue' ? 'Peek-lock: the worker locks a message, processes it, then completes it. Only then is it removed.' : mode === 'competing' ? 'Competing consumers: each message goes to exactly one worker; add workers to go faster.' : 'Message 2, 6, 10… always crash the worker. After 3 attempts they move to the dead-letter queue instead of blocking the line.'
            text(ctx, msg, w / 2, h - 16, p.muted, 11)
            return
          }
          if (mode === 'topic') {
            const cy = h / 2 - 10
            node(ctx, p, 70, cy, 'fn', 'order API', { w: 110, sub: 'publisher', color: p.muted })
            const tx = w * 0.36
            zone(ctx, p, tx - 70, cy - 50, 140, 100, 'topic: orders', p.warn, { dashed: false })
            icon(ctx, 'queue', tx, cy, 26, p.warn)
            const subs: [string, string, (r: string) => boolean][] = [['all-orders', 'no filter', () => true], ['eu-warehouse', "region = 'EU'", (r) => r === 'EU'], ['us-warehouse', "region = 'US'", (r) => r === 'US']]
            const cyc = 1.2
            const k = Math.floor(lt / cyc)
            const f = (lt % cyc) / cyc
            const region = k % 2 === 0 ? 'EU' : 'US'
            // incoming
            const ix = 125 + (tx - 70 - 125) * Math.min(1, f * 2)
            ctx.fillStyle = region === 'EU' ? p.accent : p.accent2
            rrect(ctx, ix - 14, cy - 9, 28, 18, 4)
            ctx.fill()
            text(ctx, region, ix, cy, '#fff', 9, 'center', 700)
            subs.forEach(([n, filt, test], i) => {
              const y = 80 + i * 120
              const sx = w * 0.62
              zone(ctx, p, sx - 80, y - 30, 160, 60, `sub: ${n}`, p.accent)
              mono(ctx, filt, sx, y, p.muted, 10)
              node(ctx, p, w - 70, y, 'cpu', n.replace('-', ' '), { w: 110, h: 54, color: p.accent2 })
              if (f > 0.5 && test(region)) {
                const g = (f - 0.5) * 2
                const x = tx + 70 + (sx - 80 - tx - 70) * g
                const yy = cy + (y - cy) * g
                ctx.fillStyle = region === 'EU' ? p.accent : p.accent2
                rrect(ctx, x - 14, yy - 9, 28, 18, 4)
                ctx.fill()
                text(ctx, region, x, yy, '#fff', 9, 'center', 700)
              }
              traffic(ctx, sx + 80, y, w - 126, y, lt + i * 0.2, p.accent2, 0.8, 0.6)
            })
            text(ctx, 'Publish once; each subscription gets its own copy of the messages that match its filter.', w / 2, h - 16, p.muted, 11)
            return
          }
          if (mode === 'eventgrid') {
            const cy = h / 2 - 10
            const sources: [string, 'bucket' | 'vm' | 'project'][] = [['blob created', 'bucket'], ['VM deallocated', 'vm'], ['resource group changed', 'project']]
            const gx = w * 0.45
            sources.forEach(([s, k], i) => {
              const y = 80 + i * 120
              node(ctx, p, 90, y, k, s, { w: 150, color: p.muted, sub: 'event source' })
              traffic(ctx, 165, y, gx - 70, cy, lt + i * 0.4, [p.c1, p.c2, p.c4][i], 0.7, 0.6)
            })
            ctx.fillStyle = p.surface
            ctx.strokeStyle = p.accent2
            ctx.lineWidth = 2
            rrect(ctx, gx - 70, cy - 50, 140, 100, 14)
            ctx.fill()
            ctx.stroke()
            text(ctx, 'Event Grid', gx, cy - 14, p.text, 12.5, 'center', 800)
            text(ctx, 'filters + push delivery', gx, cy + 6, p.muted, 10)
            text(ctx, 'retries with backoff', gx, cy + 22, p.muted, 10)
            const handlers: [string, 'fn' | 'globe' | 'gear'][] = [['Function: make thumbnail', 'fn'], ['Webhook: Slack alert', 'globe'], ['Logic App: audit flow', 'gear']]
            handlers.forEach(([s, k], i) => {
              const y = 80 + i * 120
              node(ctx, p, w - 100, y, k, s, { w: 170, color: p.accent2, sub: 'handler (pushed to)' })
              traffic(ctx, gx + 70, cy, w - 186, y, lt + i * 0.25, [p.c1, p.c2, p.c4][i], 0.7, 0.6)
            })
            text(ctx, 'Discrete events (“something happened”) pushed to subscribers within seconds; nothing to poll.', w / 2, h - 16, p.muted, 11)
            return
          }
          // event hubs: partitions + consumer groups
          const L = 150
          const R = w - 30
          const top = 60
          const lane = 56
          text(ctx, 'Event Hub “telemetry”: 4 partitions, an append-only log', L, 30, p.text, 12, 'left', 700)
          const rate = 2.2
          for (let pi = 0; pi < 4; pi++) {
            const y = top + pi * lane
            text(ctx, `partition ${pi}`, L - 12, y + 18, p.muted, 10.5, 'right', 650)
            ctx.fillStyle = p.surface2
            rrect(ctx, L, y, R - L, 36, 6)
            ctx.fill()
            const count = Math.floor(lt * rate + pi * 0.37)
            const cellW = 26
            const visible = Math.floor((R - L) / cellW)
            const first = Math.max(0, count - visible)
            for (let k = first; k < count; k++) {
              const x = L + (k - first) * cellW
              ctx.fillStyle = [p.c1, p.c2, p.c4, p.c5][pi]
              ctx.globalAlpha = 0.8
              rrect(ctx, x + 2, y + 4, cellW - 4, 28, 4)
              ctx.fill()
              ctx.globalAlpha = 1
              text(ctx, String(k), x + cellW / 2, y + 18, '#fff', 9, 'center', 700)
            }
            // two consumer groups with their own offsets
            const live = L + (count - first) * cellW
            const lag = L + Math.max(0, count - first - 9) * cellW
            ctx.fillStyle = p.good
            ctx.beginPath()
            ctx.moveTo(live - 2, y - 4)
            ctx.lineTo(live + 6, y - 12)
            ctx.lineTo(live - 10, y - 12)
            ctx.fill()
            ctx.fillStyle = p.warn
            ctx.beginPath()
            ctx.moveTo(lag + 2, y + 40)
            ctx.lineTo(lag + 10, y + 48)
            ctx.lineTo(lag - 6, y + 48)
            ctx.fill()
          }
          glowDot(ctx, R - 190, 30, 4, p.good)
          text(ctx, 'dashboard', R - 182, 30, p.good, 10, 'left', 650)
          glowDot(ctx, R - 100, 30, 4, p.warn)
          text(ctx, 'archiver', R - 92, 30, p.warn, 10, 'left', 650)
          const tbl = [['', 'Service Bus', 'Event Grid', 'Event Hubs'], ['shape', 'commands / jobs', 'discrete events', 'high-volume stream'], ['delivery', 'pull, lock, complete', 'push to handlers', 'readers track offsets'], ['example', 'process an order', 'react to an upload', 'millions of sensor readings']]
          const ty = top + 4 * lane + 16
          const cw = (w - 40) / 4
          tbl.forEach((row, r) => row.forEach((c, k) => text(ctx, c, 20 + k * cw, ty + r * 20, r === 0 || k === 0 ? p.text : p.muted, 10.5, 'left', r === 0 || k === 0 ? 700 : 500)))
          mono(ctx, 'consumer groups: the dashboard reads the newest events (▼ green); the archiver is 9 events behind (▲ yellow)', w / 2, h - 12, p.muted, 10)
        }}
      />
    </div>
  )
}
