import { useEffect, useMemo, useState } from 'react'
import { Canvas, rrect, text, mono } from '../../kit/Canvas'
import { Toggle, Slider } from '../../kit/controls'
import { useStepClock, phase } from '../../kit/anim'
import type { SceneProps } from '../../kit/types'
import { icon, zone } from '../cloud'

const MODES = ['fdud', 'rackfail', 'maintenance', 'vmss', 'cooldown', 'spot'] as const
const N_VM = 10
const TICKS = 288 // 5-minute ticks in a day
const CAP = 100

function load(i: number) {
  const hr = (i * 5) / 60
  const day = Math.max(0, Math.sin(((hr - 6) / 24) * Math.PI * 2)) // daytime hump
  const lunch = Math.exp(-(((hr - 12.5) / 0.8) ** 2)) * 0.6
  const noise = Math.sin(i * 1.7) * 0.05 + Math.sin(i * 0.37) * 0.07
  return 120 + 520 * (day + lunch + noise)
}

/** Run the autoscale rules over a simulated day. */
function simulate(smart: boolean) {
  let n = 2
  let above = 0
  let below = 0
  let cool = 0
  const out: { cpu: number; n: number; act: number }[] = []
  for (let i = 0; i < TICKS; i++) {
    const cpu = Math.min(1.2, load(i) / (n * CAP))
    let act = 0
    if (smart) {
      above = cpu > 0.7 ? above + 5 : 0
      below = cpu < 0.3 ? below + 5 : 0
      cool = Math.max(0, cool - 5)
      if (above >= 5 && cool === 0 && n < 10) { n++; act = 1; cool = 5; above = 0 }
      else if (below >= 10 && cool === 0 && n > 2) { n--; act = -1; cool = 5; below = 0 }
    } else {
      // instant thresholds that are close together: the classic "flapping" mistake
      if (cpu > 0.6 && n < 10) { n++; act = 1 }
      else if (cpu < 0.5 && n > 2) { n--; act = -1 }
    }
    out.push({ cpu, n, act })
  }
  return out
}

export default function Vmss({ step }: SceneProps) {
  const clock = useStepClock(step)
  const mode = MODES[step] ?? 'fdud'
  const [smart, setSmart] = useState(true)
  const [spotShare, setSpotShare] = useState(60)
  const [evict, setEvict] = useState(false)
  useEffect(() => {
    setSmart(mode !== 'cooldown')
    setEvict(false)
    if (mode !== 'spot') return
    const id = setTimeout(() => { setEvict(true); clock.restart() }, 3000)
    return () => clearTimeout(id)
  }, [mode])
  const series = useMemo(() => simulate(smart), [smart])
  const actions = series.filter((s) => s.act !== 0).length

  return (
    <div>
      <Canvas
        height={420}
        deps={[mode, smart, spotShare, evict]}
        label="Virtual machines spread across fault and update domains, and a scale set changing its instance count with CPU load"
        draw={({ ctx, w, h, t, p }) => {
          const lt = clock.local(t)
          if (mode === 'fdud' || mode === 'rackfail' || mode === 'maintenance') {
            const L = 120
            const top = 50
            const cw = (w - L - 20) / 3
            const rh = (h - top - 60) / 5
            // fault domains = columns (racks), update domains = rows
            for (let fd = 0; fd < 3; fd++) {
              const down = mode === 'rackfail' && fd === 0 && lt > 1
              zone(ctx, p, L + fd * cw + 4, top - 12, cw - 8, h - top - 40, `Fault domain ${fd}: rack ${fd}${down ? ': POWER LOST' : ''}`, down ? p.bad : p.accent, { bad: down })
              icon(ctx, 'cpu', L + fd * cw + cw - 24, top + 4, 14, down ? p.bad : p.muted)
            }
            const ud = mode === 'maintenance' ? Math.floor(lt / 1.4) % 5 : -1
            for (let u = 0; u < 5; u++) {
              const y = top + 6 + u * rh
              const active = u === ud
              text(ctx, `Update domain ${u}`, 14, y + rh / 2 - 4, active ? p.warn : p.muted, 10.5, 'left', active ? 700 : 500)
              if (active) {
                ctx.fillStyle = p.warn
                ctx.globalAlpha = 0.1
                ctx.fillRect(L, y, w - L - 20, rh - 6)
                ctx.globalAlpha = 1
                text(ctx, 'rebooting for host update…', 14, y + rh / 2 + 12, p.warn, 9.5, 'left')
              }
            }
            let up = 0
            for (let i = 0; i < N_VM; i++) {
              const fd = i % 3
              const u = i % 5
              const a = mode === 'fdud' ? phase(lt, i * 0.25, i * 0.25 + 0.4) : 1
              const x = L + fd * cw + cw / 2
              const y = top + 6 + u * rh + rh / 2 - 3
              const down = (mode === 'rackfail' && fd === 0 && lt > 1) || (mode === 'maintenance' && u === ud)
              if (!down) up++
              ctx.globalAlpha = a
              ctx.fillStyle = down ? 'rgba(239,68,68,0.15)' : p.surface
              ctx.strokeStyle = down ? p.bad : p.accent2
              ctx.lineWidth = 1.5
              rrect(ctx, x - 46, y - 15, 92, 30, 8)
              ctx.fill()
              ctx.stroke()
              icon(ctx, 'vm', x - 30, y, 14, down ? p.bad : p.accent2)
              text(ctx, `vm-${i}`, x + 6, y, down ? p.bad : p.text, 10.5, 'center', 650)
              ctx.globalAlpha = 1
            }
            const msg = mode === 'fdud' ? 'Each VM lands in a different rack (fault domain) and a different update group (update domain).' : mode === 'rackfail' ? `A rack loses power: ${up}/10 VMs keep running. No single failure takes out the app.` : `Planned maintenance walks one update domain at a time: ${up}/10 always running.`
            text(ctx, msg, w / 2, h - 16, mode === 'fdud' ? p.muted : p.good, 11.5, 'center', 700)
            return
          }
          if (mode === 'spot') {
            const total = 10
            const nSpot = Math.round((spotShare / 100) * total)
            const L = 30
            text(ctx, `Scale set: ${total - nSpot} regular VMs + ${nSpot} Spot VMs`, L, 26, p.text, 12.5, 'left', 700)
            const cw = (w - 60) / total
            for (let i = 0; i < total; i++) {
              const spot = i >= total - nSpot
              const gone = spot && evict
              const f = gone ? phase(lt, 0.2 + (i % 3) * 0.2, 1 + (i % 3) * 0.2) : 0
              const x = L + i * cw + cw / 2
              ctx.globalAlpha = 1 - f * 0.8
              ctx.fillStyle = spot ? 'rgba(167,139,250,0.2)' : p.surface
              ctx.strokeStyle = gone ? p.bad : spot ? p.accent2 : p.accent
              ctx.lineWidth = 1.6
              rrect(ctx, x - cw / 2 + 4, 50 - f * 20, cw - 8, 70, 8)
              ctx.fill()
              ctx.stroke()
              icon(ctx, 'vm', x, 72 - f * 20, 18, spot ? p.accent2 : p.accent)
              text(ctx, spot ? 'spot' : 'regular', x, 104 - f * 20, p.muted, 9.5)
              ctx.globalAlpha = 1
              if (gone && f > 0.5) text(ctx, 'evicted', x, 136, p.bad, 9.5, 'center', 700)
            }
            const reg = 0.192 // illustrative $/hour for a 4-vCPU VM
            const spotP = reg * 0.2
            const cost = (total - nSpot) * reg + nSpot * spotP
            const full = total * reg
            const by = 190
            const bw = w - 260
            const bars: [string, number, string][] = [['all regular', full, p.accent], ['your mix', cost, p.accent2]]
            bars.forEach(([lab, c, col], i) => {
              text(ctx, lab, L, by + i * 34 + 10, p.text, 11, 'left', 650)
              ctx.fillStyle = col
              rrect(ctx, L + 100, by + i * 34, (bw * c) / full, 20, 4)
              ctx.fill()
              mono(ctx, `$${c.toFixed(2)}/h  (${Math.round((c / full) * 100)}%)`, L + 108 + (bw * c) / full, by + i * 34 + 10, p.text, 10.5, 'left')
            })
            const capLeft = evict ? total - nSpot : total
            text(ctx, evict ? `Azure needed the capacity back: ${nSpot} Spot VMs evicted with 30 s notice. Capacity now ${capLeft}/10.` : 'Spot VMs use spare capacity at up to ~90% off, but can be evicted at any time.', L, h - 48, evict ? p.warn : p.muted, 11.5, 'left', 700)
            text(ctx, 'Good for: batch jobs, CI builds, rendering, stateless workers that tolerate interruptions.', L, h - 24, p.muted, 10.5, 'left')
            return
          }
          // autoscale chart
          const L = 46
          const R = w - 20
          const T = 30
          const mid = T + (h - 90) * 0.55
          const B = h - 50
          const X = (i: number) => L + (i / TICKS) * (R - L)
          const prog = Math.floor(Math.min(1, lt / 6) * TICKS)
          ctx.strokeStyle = p.axis
          ctx.beginPath()
          ctx.moveTo(L, T)
          ctx.lineTo(L, B)
          ctx.lineTo(R, B)
          ctx.stroke()
          const cpuY = (v: number) => mid - Math.min(1, v) * (mid - T)
          // thresholds
          const th: [number, string, string][] = smart ? [[0.7, 'scale out if avg CPU > 70% for 5 min', p.bad], [0.3, 'scale in if avg CPU < 30% for 10 min', p.good]] : [[0.6, 'scale out if CPU > 60% (instantly)', p.bad], [0.5, 'scale in if CPU < 50% (instantly)', p.good]]
          th.forEach(([v, s, c]) => {
            ctx.strokeStyle = c
            ctx.setLineDash([5, 5])
            ctx.beginPath()
            ctx.moveTo(L, cpuY(v))
            ctx.lineTo(R, cpuY(v))
            ctx.stroke()
            ctx.setLineDash([])
            text(ctx, s, R - 4, cpuY(v) - 8, c, 10, 'right', 650)
          })
          text(ctx, 'average CPU', L + 6, T + 4, p.accent, 10.5, 'left', 700)
          ctx.strokeStyle = p.accent
          ctx.lineWidth = 2
          ctx.beginPath()
          for (let i = 0; i < prog; i++) {
            const y = cpuY(series[i].cpu)
            if (i) ctx.lineTo(X(i), y)
            else ctx.moveTo(X(i), y)
          }
          ctx.stroke()
          // instance count steps
          const nY = (n: number) => B - (n / 10) * (B - mid - 16)
          text(ctx, 'instances', L + 6, mid + 14, p.accent2, 10.5, 'left', 700)
          ctx.strokeStyle = p.accent2
          ctx.lineWidth = 2
          ctx.beginPath()
          for (let i = 0; i < prog; i++) {
            const y = nY(series[i].n)
            if (i) ctx.lineTo(X(i), nY(series[i - 1].n))
            if (i) ctx.lineTo(X(i), y)
            else ctx.moveTo(X(i), y)
          }
          ctx.stroke()
          for (let i = 0; i < prog; i++) {
            if (!series[i].act) continue
            ctx.fillStyle = series[i].act > 0 ? p.bad : p.good
            ctx.beginPath()
            ctx.arc(X(i), nY(series[i].n), 2.5, 0, Math.PI * 2)
            ctx.fill()
          }
          for (let hr = 0; hr <= 24; hr += 4) text(ctx, `${String(hr).padStart(2, '0')}:00`, X((hr * 60) / 5), B + 14, p.muted, 9.5)
          const cur = series[Math.max(0, prog - 1)]
          mono(ctx, `${actions} scaling actions today  ·  now: ${cur.n} instances at ${Math.round(Math.min(1, cur.cpu) * 100)}% CPU`, w / 2, h - 12, smart ? p.muted : p.bad, 11)
        }}
      />
      {(mode === 'vmss' || mode === 'cooldown') && (
        <div className="border-t border-line px-4 py-3">
          <Toggle label="Use sensible rules (duration + cooldown + wide gap)" checked={smart} onChange={(v) => { setSmart(v); clock.restart() }} />
        </div>
      )}
      {mode === 'spot' && (
        <div className="grid items-center gap-x-6 gap-y-3 border-t border-line px-4 py-4 sm:grid-cols-2">
          <Slider label="Share of Spot VMs" value={spotShare} min={0} max={100} step={10} onChange={setSpotShare} unit="%" />
          <Toggle label="Eviction event" checked={evict} onChange={(v) => { setEvict(v); clock.restart() }} />
        </div>
      )}
    </div>
  )
}
