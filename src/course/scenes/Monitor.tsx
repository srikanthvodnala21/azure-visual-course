import { useEffect, useState } from 'react'
import { Canvas, rrect, text, mono, glowDot } from '../../kit/Canvas'
import { Slider } from '../../kit/controls'
import { useStepClock, phase, rng } from '../../kit/anim'
import type { SceneProps } from '../../kit/types'
import { node, traffic, icon } from '../cloud'

const MODES = ['signals', 'alert', 'kql', 'budget', 'pricing', 'advisor'] as const
const cpuAt = (x: number) => 0.35 + 0.15 * Math.sin(x * 0.4) + (x > 30 && x < 52 ? 0.5 * Math.min(1, (x - 30) / 4) * Math.min(1, (52 - x) / 4) : 0) + Math.sin(x * 2.3) * 0.03

export default function Monitor({ step }: SceneProps) {
  const clock = useStepClock(step)
  const mode = MODES[step] ?? 'signals'
  const [hours, setHours] = useState(730)
  useEffect(() => setHours(730), [mode])

  return (
    <div>
      <Canvas
        height={420}
        deps={[mode, hours]}
        label="Monitoring signals, an alert firing, a log query, a budget forecast and pricing options"
        draw={({ ctx, w, h, t, p }) => {
          const lt = clock.local(t)
          if (mode === 'signals') {
            const pw = (w - 50) / 3
            const titles = ['Metrics: numbers over time', 'Logs: timestamped records', 'Traces: one request across services']
            titles.forEach((s, i) => {
              const x = 15 + i * (pw + 10)
              ctx.fillStyle = p.surface2
              rrect(ctx, x, 16, pw, h - 32, 12)
              ctx.fill()
              text(ctx, s, x + 12, 34, p.text, 11.5, 'left', 700)
            })
            // metrics
            const mx = 27
            const mw = pw - 24
            ctx.strokeStyle = p.accent
            ctx.lineWidth = 2
            ctx.beginPath()
            for (let i = 0; i <= 60; i++) {
              const x = mx + (i / 60) * mw
              const v = cpuAt(lt * 3 + i * 0.5)
              const y = h - 60 - Math.min(1, v) * (h - 140)
              if (i) ctx.lineTo(x, y)
              else ctx.moveTo(x, y)
            }
            ctx.stroke()
            mono(ctx, 'Percentage CPU, 1-min points', mx + mw / 2, h - 40, p.muted, 10)
            // logs
            const lx = 15 + pw + 10 + 12
            const R = rng(Math.floor(lt * 2.5))
            const msgs = ['GET /api/orders 200 41ms', 'POST /api/cart 201 88ms', 'GET /api/orders 500 1203ms', 'user 4411 signed in', 'GET /img/logo.png 304 3ms', 'payment authorised', 'WARN retrying db connection']
            for (let i = 0; i < 14; i++) {
              const m = msgs[Math.floor(R() * msgs.length)]
              const bad = m.includes(' 500') || m.startsWith('WARN')
              mono(ctx, `12:0${(i + Math.floor(lt)) % 10}:${String(Math.floor(R() * 60)).padStart(2, '0')} ${m}`, lx, 58 + i * 22, bad ? p.bad : p.muted, 9.5, 'left')
            }
            // traces
            const tx = 15 + 2 * (pw + 10) + 12
            const spans: [string, number, number, number][] = [['GET /checkout', 0, 1, 0], ['auth service', 0.02, 0.12, 1], ['cart service', 0.15, 0.4, 1], ['SQL: SELECT cart', 0.18, 0.36, 2], ['payment API', 0.45, 0.92, 1], ['3rd-party bank', 0.5, 0.88, 2]]
            const tw = pw - 24
            const prog = phase(lt % 4, 0, 2.5)
            spans.forEach(([n, a, b, d], i) => {
              const y = 60 + i * 44
              const f = Math.max(0, Math.min(1, (prog - a) / (b - a)))
              ctx.fillStyle = [p.accent, p.accent2, p.c4][d]
              rrect(ctx, tx + a * tw, y + 14, Math.max(3, (b - a) * tw * f), 14, 4)
              ctx.fill()
              text(ctx, n, tx + a * tw + d * 0, y + 6, p.text, 10, 'left', 600)
            })
            mono(ctx, 'the bank call is the slow part', tx + tw / 2, h - 40, p.warn, 10)
            return
          }
          if (mode === 'alert') {
            const L = 46
            const R = w * 0.62
            const T = 40
            const B = h - 60
            const X = (i: number) => L + (i / 70) * (R - L)
            const Y = (v: number) => B - Math.min(1.05, v) * (B - T)
            const n = Math.min(70, Math.floor(lt * 9))
            ctx.strokeStyle = p.axis
            ctx.beginPath()
            ctx.moveTo(L, T)
            ctx.lineTo(L, B)
            ctx.lineTo(R, B)
            ctx.stroke()
            ctx.strokeStyle = p.bad
            ctx.setLineDash([5, 5])
            ctx.beginPath()
            ctx.moveTo(L, Y(0.8))
            ctx.lineTo(R, Y(0.8))
            ctx.stroke()
            ctx.setLineDash([])
            text(ctx, 'threshold: average CPU > 80% over 5 minutes', L + 6, Y(0.8) - 10, p.bad, 10.5, 'left', 650)
            ctx.strokeStyle = p.accent
            ctx.lineWidth = 2
            ctx.beginPath()
            let firedAt = -1
            let run = 0
            for (let i = 0; i <= n; i++) {
              const v = cpuAt(i)
              run = v > 0.8 ? run + 1 : 0
              if (run >= 5 && firedAt < 0) firedAt = i
              if (i) ctx.lineTo(X(i), Y(v))
              else ctx.moveTo(X(i), Y(v))
            }
            ctx.stroke()
            text(ctx, 'minutes →', R, B + 16, p.muted, 10, 'right')
            const ax = w * 0.8
            node(ctx, p, ax, 70, 'chart', 'alert rule', { w: 130, color: firedAt >= 0 ? p.bad : p.muted, glow: firedAt >= 0, sub: firedAt >= 0 ? 'FIRED (Sev 2)' : 'evaluating every 1 min' })
            if (firedAt >= 0) {
              ctx.fillStyle = p.bad
              ctx.beginPath()
              ctx.arc(X(firedAt), Y(cpuAt(firedAt)), 6, 0, Math.PI * 2)
              ctx.fill()
              const acts: [string, 'user' | 'globe' | 'gear' | 'fn'][] = [['email on-call', 'user'], ['SMS / push', 'user'], ['webhook → Teams', 'globe'], ['runbook: scale out', 'gear']]
              acts.forEach(([a, k], i) => {
                const y = 170 + i * 58
                node(ctx, p, ax, y, k, a, { w: 150, h: 46, color: p.warn })
                traffic(ctx, ax, 102, ax - 76, y, lt + i * 0.2, p.warn, 0.8, 0.8, false)
              })
              text(ctx, 'action group', ax, 140, p.warn, 10.5, 'center', 700)
            }
            return
          }
          if (mode === 'kql') {
            const lines = ['requests', '| where timestamp > ago(1h)', '| where resultCode >= 500', '| summarize failures = count() by bin(timestamp, 5m)', '| render timechart']
            const rows = ['1,284,330 rows', '53,912 rows', '1,207 rows', '12 rows (one per 5 min)', 'chart']
            const k = Math.min(lines.length - 1, Math.floor(lt / 1.2))
            ctx.fillStyle = p.dark ? '#0b0f1a' : '#f3f5fa'
            rrect(ctx, 16, 16, w * 0.55, 150, 10)
            ctx.fill()
            text(ctx, 'Log Analytics: KQL query', 30, 32, p.muted, 10.5, 'left', 700)
            lines.forEach((l, i) => {
              const on = i <= k
              if (i === k) {
                ctx.fillStyle = p.accent
                ctx.globalAlpha = 0.15
                ctx.fillRect(18, 46 + i * 22, w * 0.55 - 4, 20)
                ctx.globalAlpha = 1
              }
              mono(ctx, l, 30, 56 + i * 22, on ? (i === 0 ? p.accent2 : p.text) : p.muted, 11, 'left')
              if (on) mono(ctx, `→ ${rows[i]}`, w * 0.55 + 30, 56 + i * 22, i === k ? p.good : p.muted, 10.5, 'left')
            })
            // funnel
            const fy = 190
            const widths = [1, 0.62, 0.3, 0.12]
            widths.forEach((f, i) => {
              if (i > k) return
              ctx.fillStyle = p.accent
              ctx.globalAlpha = 0.25 + i * 0.18
              rrect(ctx, w / 2 - (f * (w - 60)) / 2, fy + i * 26, f * (w - 60), 20, 5)
              ctx.fill()
              ctx.globalAlpha = 1
            })
            if (k >= 4) {
              const L = 40
              const R = w - 30
              const B = h - 24
              const T = fy + 110
              const vals = [3, 4, 2, 5, 3, 41, 188, 260, 197, 52, 6, 4]
              const max = 260
              vals.forEach((v, i) => {
                const x = L + (i / vals.length) * (R - L)
                const bw = (R - L) / vals.length - 6
                const f = phase(lt - 4.8, i * 0.05, i * 0.05 + 0.4)
                ctx.fillStyle = v > 100 ? p.bad : p.accent2
                rrect(ctx, x, B - (v / max) * (B - T) * f, bw, (v / max) * (B - T) * f, 3)
                ctx.fill()
              })
              text(ctx, 'failed requests per 5 min: an incident around 12:30', L, T - 8, p.text, 10.5, 'left', 650)
            }
            return
          }
          if (mode === 'budget') {
            const L = 56
            const R = w - 24
            const T = 40
            const B = h - 50
            const budget = 5000
            const X = (d: number) => L + (d / 30) * (R - L)
            const Y = (v: number) => B - (v / 7000) * (B - T)
            const spend = (d: number) => d * 150 + (d > 12 ? (d - 12) * 95 : 0)
            const today = Math.min(18, lt * 4)
            ctx.strokeStyle = p.axis
            ctx.beginPath()
            ctx.moveTo(L, T)
            ctx.lineTo(L, B)
            ctx.lineTo(R, B)
            ctx.stroke()
            for (let v = 0; v <= 7000; v += 1000) text(ctx, `$${v / 1000}k`, L - 8, Y(v), p.muted, 9.5, 'right')
            ;[0.5, 0.8, 1].forEach((f) => {
              ctx.strokeStyle = f === 1 ? p.bad : p.warn
              ctx.setLineDash([5, 5])
              ctx.beginPath()
              ctx.moveTo(L, Y(budget * f))
              ctx.lineTo(R, Y(budget * f))
              ctx.stroke()
              ctx.setLineDash([])
              text(ctx, `${f * 100}% of $5,000 budget`, R - 4, Y(budget * f) - 9, f === 1 ? p.bad : p.warn, 10, 'right', 650)
            })
            ctx.strokeStyle = p.accent
            ctx.lineWidth = 2.5
            ctx.beginPath()
            for (let d = 0; d <= today; d += 0.25) {
              if (d) ctx.lineTo(X(d), Y(spend(d)))
              else ctx.moveTo(X(d), Y(spend(d)))
            }
            ctx.stroke()
            if (today >= 18) {
              ctx.strokeStyle = p.accent2
              ctx.setLineDash([6, 5])
              ctx.beginPath()
              ctx.moveTo(X(18), Y(spend(18)))
              ctx.lineTo(X(30), Y(spend(30)))
              ctx.stroke()
              ctx.setLineDash([])
              text(ctx, `forecast: $${spend(30).toLocaleString()} by month end`, X(24), Y(spend(26)) - 14, p.accent2, 11, 'center', 700)
            }
            ;[0.5, 0.8].forEach((f) => {
              const d = [...Array(120).keys()].map((i) => i / 4).find((x) => spend(x) >= budget * f) ?? 99
              if (d <= today) {
                glowDot(ctx, X(d), Y(budget * f), 5, p.warn)
                text(ctx, `alert email: ${f * 100}% reached (day ${Math.ceil(d)})`, X(d) + 8, Y(budget * f) + 14, p.warn, 10, 'left', 650)
              }
            })
            for (let d = 0; d <= 30; d += 5) text(ctx, `day ${d}`, X(d), B + 14, p.muted, 9.5)
            text(ctx, 'A new service was left running at day 12: spending accelerates.', L + 8, T + 4, p.muted, 10.5, 'left')
            return
          }
          if (mode === 'pricing') {
            const payg = 0.192
            const opts: [string, number, boolean, string][] = [
              ['Pay-as-you-go', payg * hours, true, 'billed per second, only when running'],
              ['Savings plan (1 yr)', payg * 0.8 * 730, false, 'commit $/hour across many services'],
              ['Reserved instance (1 yr)', payg * 0.64 * 730, false, 'paid for every hour, used or not'],
              ['Reserved instance (3 yr)', payg * 0.43 * 730, false, 'biggest discount, longest commitment'],
              ['Spot', payg * 0.15 * hours, true, 'can be evicted at any moment'],
            ]
            const max = payg * 730
            text(ctx, `One 4-vCPU VM running ${hours} hours this month (illustrative prices)`, 20, 26, p.text, 12, 'left', 700)
            const best = opts.slice(0, 4).reduce((a, b) => (b[1] < a[1] ? b : a))
            opts.forEach(([n, c, usage, note], i) => {
              const y = 52 + i * 62
              const bw = w - 350
              text(ctx, n, 20, y + 12, n === best[0] ? p.good : p.text, 12, 'left', 750)
              text(ctx, note, 20, y + 30, p.muted, 10, 'left')
              ctx.fillStyle = i === 4 ? p.accent2 : usage ? p.accent : p.c4
              rrect(ctx, 230, y + 2, Math.max(4, (bw * c) / max), 24, 5)
              ctx.fill()
              mono(ctx, `$${c.toFixed(0)}/month`, 238 + (bw * c) / max, y + 14, p.text, 11, 'left')
            })
            text(ctx, hours < 400 ? 'Part-time workloads: pay-as-you-go wins, since commitments charge for hours you don’t use.' : 'Always-on workloads: commitments save a lot.', 20, h - 18, p.accent2, 11.5, 'left', 700)
            return
          }
          // advisor
          const recs: [string, string, number, 'vm' | 'disk' | 'gear' | 'bucket'][] = [
            ['Right-size vm-report: average CPU 6%', 'D8s → D2s', 410, 'vm'],
            ['Auto-shutdown dev VMs nights and weekends', '7 VMs × 128 h/week', 690, 'gear'],
            ['Delete 9 unattached managed disks', 'orphaned after VM deletion', 185, 'disk'],
            ['Move 40 TB of old logs to the Cool tier', 'not read in 90 days', 360, 'bucket'],
          ]
          let total = 0
          recs.forEach(([a, b, save, k], i) => {
            const y = 40 + i * 74
            const on = lt > 0.5 + i * 0.8
            ctx.fillStyle = on ? p.surface2 : p.surface
            rrect(ctx, 20, y, w - 40, 62, 10)
            ctx.fill()
            icon(ctx, k, 50, y + 31, 22, on ? p.good : p.muted)
            text(ctx, a, 80, y + 22, p.text, 12, 'left', 700)
            text(ctx, b, 80, y + 42, p.muted, 10.5, 'left')
            if (on) {
              total += save
              mono(ctx, `−$${save}/mo`, w - 36, y + 31, p.good, 13, 'right')
            }
          })
          text(ctx, `Potential savings: $${total.toLocaleString()} per month`, w / 2, h - 30, p.good, 15, 'center', 800)
        }}
      />
      {mode === 'pricing' && (
        <div className="border-t border-line px-4 py-4">
          <Slider label="Hours the VM runs per month" value={hours} min={40} max={730} step={10} onChange={setHours} unit="h" />
        </div>
      )}
    </div>
  )
}
