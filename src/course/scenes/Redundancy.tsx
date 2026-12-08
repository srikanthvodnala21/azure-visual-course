import { useEffect, useState } from 'react'
import { Canvas, rrect, text, mono, glowDot } from '../../kit/Canvas'
import { Segmented, Slider } from '../../kit/controls'
import { useStepClock, phase } from '../../kit/anim'
import type { SceneProps } from '../../kit/types'
import { zone, icon } from '../cloud'

const MODES = ['tiers', 'lrs', 'zrs', 'grs', 'gzrs', 'cosmos'] as const
type Opt = 'LRS' | 'ZRS' | 'GRS' | 'GZRS'
type Fail = 'none' | 'disk' | 'zone' | 'region'
// copies: [region 0 = primary | 1 = secondary, zone index 0..2, rack offset]
const COPIES: Record<Opt, [number, number, number][]> = {
  LRS: [[0, 0, 0], [0, 0, 1], [0, 0, 2]],
  ZRS: [[0, 0, 0], [0, 1, 0], [0, 2, 0]],
  GRS: [[0, 0, 0], [0, 0, 1], [0, 0, 2], [1, 0, 0], [1, 0, 1], [1, 0, 2]],
  GZRS: [[0, 0, 0], [0, 1, 0], [0, 2, 0], [1, 0, 0], [1, 0, 1], [1, 0, 2]],
}
const TIERS = [
  { name: 'Hot', store: 0.018, read: 0, first: 'milliseconds', min: 0 },
  { name: 'Cool', store: 0.01, read: 0.01, first: 'milliseconds', min: 30 },
  { name: 'Cold', store: 0.0036, read: 0.03, first: 'milliseconds', min: 90 },
  { name: 'Archive', store: 0.002, read: 0.02, first: 'hours (rehydrate first)', min: 180 },
]
const LEVELS = ['Strong', 'Bounded staleness', 'Session', 'Consistent prefix', 'Eventual'] as const

export default function Redundancy({ step }: SceneProps) {
  const clock = useStepClock(step)
  const mode = MODES[step] ?? 'tiers'
  const [fail, setFail] = useState<Fail>('none')
  const [tier, setTier] = useState(3)
  const [level, setLevel] = useState(0)
  useEffect(() => {
    setFail(mode === 'lrs' ? 'zone' : mode === 'zrs' ? 'zone' : mode === 'grs' || mode === 'gzrs' ? 'region' : 'none')
    setTier(3)
    setLevel(0)
  }, [mode])
  const opt: Opt = mode === 'zrs' ? 'ZRS' : mode === 'grs' ? 'GRS' : mode === 'gzrs' ? 'GZRS' : 'LRS'
  const survives = (o: Opt, f: Fail) => {
    const alive = COPIES[o].filter(([r, z, k]) => !(f === 'disk' && r === 0 && z === 0 && k === 0) && !(f === 'zone' && r === 0 && z === 0) && !(f === 'region' && r === 0))
    return alive.length > 0
  }

  return (
    <div>
      <Canvas
        height={430}
        deps={[mode, fail, tier, level]}
        label="Where Azure Storage keeps copies of your data for each redundancy option, and which failures each survives"
        draw={({ ctx, w, h, t, p }) => {
          const lt = clock.local(t)
          if (mode === 'tiers') {
            const T = TIERS[tier]
            text(ctx, 'Blob access tiers: same API, different trade-offs (approximate per-GB prices)', 20, 24, p.text, 12, 'left', 700)
            TIERS.forEach((x, i) => {
              const y = 50 + i * 56
              const on = i === tier
              ctx.fillStyle = on ? p.accent : p.surface2
              rrect(ctx, 20, y, w - 40, 46, 10)
              ctx.fill()
              const c = on ? '#fff' : p.text
              text(ctx, x.name, 36, y + 23, c, 13, 'left', 800)
              mono(ctx, `store $${x.store}/GB·mo`, w * 0.24, y + 23, c, 10.5, 'left')
              mono(ctx, x.read ? `read $${x.read}/GB` : 'reads free', w * 0.46, y + 23, c, 10.5, 'left')
              mono(ctx, `first byte: ${x.first}`, w * 0.62, y + 23, c, 10.5, 'left')
              if (x.min) text(ctx, `min ${x.min} d`, w - 36, y + 23, on ? '#fff' : p.muted, 10, 'right')
            })
            // rehydration timeline
            const y0 = h - 120
            text(ctx, `Reading a 1 GB backup from ${T.name}:`, 20, y0, p.text, 12, 'left', 700)
            const L = 20
            const R = w - 20
            const total = tier === 3 ? 15 : 0.2 // hours (standard-priority rehydration can take up to 15 h)
            const prog = phase(lt, 0.3, 4.3)
            ctx.fillStyle = p.surface2
            rrect(ctx, L, y0 + 16, R - L, 22, 6)
            ctx.fill()
            if (tier === 3) {
              ctx.fillStyle = p.warn
              rrect(ctx, L, y0 + 16, (R - L) * 0.97 * prog, 22, 6)
              ctx.fill()
              text(ctx, prog < 1 ? `rehydrating to Hot/Cool… ${(prog * total).toFixed(1)} h` : 'rehydrated: now readable', L + 10, y0 + 27, '#fff', 10.5, 'left', 700)
            } else {
              ctx.fillStyle = p.good
              rrect(ctx, L, y0 + 16, Math.max(10, (R - L) * 0.03 * Math.min(1, prog * 8)), 22, 6)
              ctx.fill()
              text(ctx, 'data starts arriving in milliseconds', L + 40, y0 + 27, p.good, 10.5, 'left', 700)
            }
            text(ctx, tier === 3 ? 'Archive is offline storage: perfect for compliance copies, terrible for anything you might need quickly.' : 'Online tier: readable immediately; colder tiers just cost more per read.', 20, y0 + 64, p.muted, 11, 'left')
            return
          }
          if (mode === 'cosmos') {
            const wx = 120
            const ex = w - 140
            const cy = 120
            zone(ctx, p, 20, 40, 220, 160, 'West Europe (write region)', p.accent)
            zone(ctx, p, w - 240, 40, 220, 160, 'East US (read region)', p.accent2)
            icon(ctx, 'db', wx, cy, 34, p.accent)
            icon(ctx, 'db', ex, cy, 34, p.accent2)
            const cyc = 4
            const c = lt % cyc
            const writeVal = Math.floor(lt / cyc) + 1
            const replDelay = 1.6
            const replicated = c > replDelay
            // write
            if (c < 0.4) glowDot(ctx, wx - 60 + 60 * (c / 0.4), cy, 5, p.good)
            text(ctx, `write: stock = ${writeVal}`, wx, cy + 40, p.good, 11, 'center', 700)
            if (c > 0.4 && c < replDelay) {
              const f = (c - 0.4) / (replDelay - 0.4)
              glowDot(ctx, wx + 30 + (ex - wx - 60) * f, cy - 10, 4, p.accent2)
            }
            text(ctx, 'replication across the Atlantic ≈ 80 ms (drawn slowed down)', w / 2, cy - 36, p.muted, 10)
            // reader in East US reads at c = 1.0
            const strong = level === 0
            const bounded = level === 1
            const readAt = 1.0
            const waits = strong
            const value = strong ? writeVal : replicated ? writeVal : bounded ? Math.max(1, writeVal - 1) : writeVal - 1
            if (c > readAt) {
              text(ctx, waits && !replicated ? 'reader waits for the latest write…' : `read: stock = ${value}${value < writeVal ? ' (stale)' : ''}`, ex, cy + 40, value < writeVal ? p.warn : p.good, 11, 'center', 700)
            }
            const rows: [string, string, string][] = [
              ['Strong', 'always the latest write', 'highest latency, single-write-region only'],
              ['Bounded staleness', 'at most K versions or T seconds behind', 'a guaranteed limit on staleness'],
              ['Session', 'you always see your own writes', 'the default; best for most apps'],
              ['Consistent prefix', 'never out of order, may lag', 'like reading a delayed feed'],
              ['Eventual', 'may be stale or out of order for a while', 'lowest latency and cost'],
            ]
            rows.forEach(([n, a, b], i) => {
              const y = 236 + i * 34
              const on = i === level
              ctx.fillStyle = on ? p.accent2 : p.surface2
              ctx.globalAlpha = on ? 0.9 : 1
              rrect(ctx, 20, y, w - 40, 28, 7)
              ctx.fill()
              ctx.globalAlpha = 1
              text(ctx, n, 32, y + 14, on ? '#0b0f1a' : p.text, 11, 'left', 800)
              text(ctx, a, w * 0.27, y + 14, on ? '#0b0f1a' : p.text, 10.5, 'left')
              text(ctx, b, w - 32, y + 14, on ? '#0b0f1a' : p.muted, 10, 'right')
            })
            return
          }
          // redundancy layout: primary region with three zones, secondary region with one data centre
          const pr = { x: 20, y: 34, w: w * 0.6, h: h - 160 }
          const sr = { x: pr.x + pr.w + 20, y: 34, w: w - pr.w - 60, h: h - 160 }
          zone(ctx, p, pr.x, pr.y, pr.w, pr.h, `primary region: West Europe${fail === 'region' ? ': OUTAGE' : ''}`, fail === 'region' ? p.bad : p.accent, { bad: fail === 'region' })
          const geo = opt === 'GRS' || opt === 'GZRS'
          zone(ctx, p, sr.x, sr.y, sr.w, sr.h, 'paired region: North Europe', geo ? p.accent2 : p.border, { dashed: !geo })
          const zw = (pr.w - 40) / 3
          for (let z = 0; z < 3; z++) {
            const zx = pr.x + 14 + z * (zw + 6)
            const down = (fail === 'zone' && z === 0) || fail === 'region'
            zone(ctx, p, zx, pr.y + 30, zw, pr.h - 50, `zone ${z + 1}`, down ? p.bad : p.border, { bad: down && fail !== 'region' })
          }
          const pos = ([r, z, k]: [number, number, number]): [number, number] =>
            r === 0 ? [pr.x + 14 + z * (zw + 6) + zw / 2, pr.y + 80 + k * 62] : [sr.x + sr.w / 2, sr.y + 80 + k * 62]
          COPIES[opt].forEach((cp, i) => {
            const [x, y] = pos(cp)
            const [r, z, k] = cp
            const lost = (fail === 'disk' && r === 0 && z === 0 && k === 0) || (fail === 'zone' && r === 0 && z === 0) || (fail === 'region' && r === 0)
            const a = phase(lt, i * 0.25, i * 0.25 + 0.4)
            ctx.globalAlpha = a
            ctx.fillStyle = lost ? 'rgba(239,68,68,0.15)' : r === 1 ? 'rgba(167,139,250,0.2)' : p.surface
            ctx.strokeStyle = lost ? p.bad : r === 1 ? p.accent2 : p.accent
            ctx.lineWidth = 1.6
            rrect(ctx, x - 48, y - 20, 96, 40, 8)
            ctx.fill()
            ctx.stroke()
            icon(ctx, 'disk', x - 30, y, 16, lost ? p.bad : r === 1 ? p.accent2 : p.accent)
            text(ctx, lost ? 'lost' : `copy ${i + 1}`, x + 8, y, lost ? p.bad : p.text, 10.5, 'center', 700)
            ctx.globalAlpha = 1
          })
          if (geo) {
            const [x1, y1] = pos([0, opt === 'GZRS' ? 2 : 0, 0])
            const [x2, y2] = pos([1, 0, 0])
            const f = (lt * 0.4) % 1
            glowDot(ctx, x1 + 48 + (x2 - 48 - x1 - 48) * f, y1 + (y2 - y1) * f, 3.5, p.accent2)
            text(ctx, 'async copy', (x1 + x2) / 2, y1 - 26, p.accent2, 10, 'center', 650)
          }
          // survival table
          const ty = h - 112
          const opts: Opt[] = ['LRS', 'ZRS', 'GRS', 'GZRS']
          const fails: Fail[] = ['disk', 'zone', 'region']
          const cw = (w - 40) / 5
          text(ctx, 'survives a…', 20, ty + 10, p.muted, 10.5, 'left', 650)
          fails.forEach((f, j) => text(ctx, f === 'disk' ? 'disk / rack failure' : f === 'zone' ? 'zone (data centre) outage' : 'region outage', 20 + (j + 1.5) * cw, ty + 10, f === fail ? p.text : p.muted, 10.5, 'center', 700))
          opts.forEach((o, i) => {
            const y = ty + 30 + i * 20
            const on = o === opt
            if (on) {
              ctx.fillStyle = p.surface2
              rrect(ctx, 14, y - 9, w - 28, 18, 5)
              ctx.fill()
            }
            text(ctx, `${o} (${COPIES[o].length} copies)`, 20, y, on ? p.text : p.muted, 10.5, 'left', on ? 800 : 500)
            fails.forEach((f, j) => {
              const ok = survives(o, f)
              text(ctx, ok ? '✓' : '✗', 20 + (j + 1.5) * cw, y, ok ? p.good : p.bad, 12, 'center', 800)
            })
          })
          mono(ctx, survives(opt, fail) || fail === 'none' ? `${opt}: data safe` : `${opt}: data unavailable or lost`, sr.x + sr.w / 2, sr.y + sr.h - 18, survives(opt, fail) || fail === 'none' ? p.good : p.bad, 11)
        }}
      />
      {mode === 'tiers' && (
        <div className="border-t border-line px-4 py-3">
          <Segmented label="Tier" options={TIERS.map((x, i) => ({ value: String(i), label: x.name }))} value={String(tier)} onChange={(v) => { setTier(Number(v)); clock.restart() }} />
        </div>
      )}
      {(mode === 'lrs' || mode === 'zrs' || mode === 'grs' || mode === 'gzrs') && (
        <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3">
          <span className="text-sm text-muted">Simulate</span>
          <Segmented options={[{ value: 'none', label: 'no failure' }, { value: 'disk', label: 'disk failure' }, { value: 'zone', label: 'zone outage' }, { value: 'region', label: 'region outage' }]} value={fail} onChange={setFail} />
        </div>
      )}
      {mode === 'cosmos' && (
        <div className="border-t border-line px-4 py-4">
          <Slider label="Consistency level" value={level} min={0} max={4} step={1} onChange={setLevel} format={(v) => LEVELS[v]} />
        </div>
      )}
    </div>
  )
}
