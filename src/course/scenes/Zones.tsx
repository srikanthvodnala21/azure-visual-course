import { useEffect, useState } from 'react'
import { Canvas, text, mono, glowDot } from '../../kit/Canvas'
import { Toggle } from '../../kit/controls'
import { useStepClock, phase } from '../../kit/anim'
import type { SceneProps } from '../../kit/types'
import { drawMap, mapProj, arcPts, strokePath, pathAt, node, zone, icon, traffic, type Place } from '../cloud'

const MODES = ['map', 'pairs', 'azs', 'zonal', 'zr', 'geo'] as const
const PAIRS: [Place, Place][] = [
  [{ name: 'East US', lat: 37.4, lon: -79.4 }, { name: 'West US', lat: 37.8, lon: -122.4 }],
  [{ name: 'North Europe', lat: 53.3, lon: -6.3 }, { name: 'West Europe', lat: 52.4, lon: 4.9 }],
  [{ name: 'UK South', lat: 51.5, lon: -0.1 }, { name: 'UK West', lat: 51.5, lon: -3.2 }],
  [{ name: 'Central India', lat: 18.6, lon: 73.9 }, { name: 'South India', lat: 13.1, lon: 80.3 }],
  [{ name: 'Southeast Asia', lat: 1.3, lon: 103.8 }, { name: 'East Asia', lat: 22.3, lon: 114.2 }],
  [{ name: 'Japan East', lat: 35.7, lon: 139.8 }, { name: 'Japan West', lat: 34.7, lon: 135.5 }],
  [{ name: 'Australia East', lat: -33.9, lon: 151.2 }, { name: 'Australia SE', lat: -37.8, lon: 145 }],
  [{ name: 'Brazil South', lat: -23.5, lon: -46.6 }, { name: 'South Central US', lat: 29.4, lon: -98.5 }],
  [{ name: 'South Africa N.', lat: -26.2, lon: 28 }, { name: 'South Africa W.', lat: -33.9, lon: 18.4 }],
]

export default function Zones({ step }: SceneProps) {
  const clock = useStepClock(step)
  const mode = MODES[step] ?? 'map'
  const [zoneDown, setZoneDown] = useState(false)
  const [regionDown, setRegionDown] = useState(false)
  useEffect(() => {
    setZoneDown(mode === 'zonal' || mode === 'zr')
    setRegionDown(false)
    if (mode !== 'geo') return
    const id = setTimeout(() => { setRegionDown(true); clock.restart() }, 2500)
    return () => clearTimeout(id)
  }, [mode])

  return (
    <div>
      <Canvas
        height={420}
        deps={[mode, zoneDown, regionDown]}
        label="Azure regions and their pairs on a world map, availability zones inside a region, and failover between paired regions"
        draw={({ ctx, w, h, t, p }) => {
          const lt = clock.local(t)
          if (mode === 'map' || mode === 'pairs') {
            const mh = h - 36
            drawMap(ctx, p, 10, 10, w - 20, mh)
            const { P } = mapProj(10, 10, w - 20, mh)
            PAIRS.forEach(([a, b], i) => {
              const ap = mode === 'map' ? phase(lt, i * 0.2, i * 0.2 + 0.4) : 1
              if (ap <= 0) return
              ctx.globalAlpha = ap
              const pa = P(a)
              const pb = P(b)
              if (mode === 'pairs') {
                const pts = arcPts(pa, pb, 0.35, 16)
                strokePath(ctx, pts, p.accent2, 2, 0.8)
                const [x, y] = pathAt(pts, (lt * 0.5 + i * 0.1) % 1)
                glowDot(ctx, x, y, 3, p.accent2)
                const [x2, y2] = pathAt(pts, 1 - ((lt * 0.5 + i * 0.1 + 0.5) % 1))
                glowDot(ctx, x2, y2, 3, p.accent2)
              }
              for (const [pl, pt] of [[a, pa], [b, pb]] as [Place, [number, number]][]) {
                ctx.fillStyle = p.accent
                ctx.beginPath()
                ctx.arc(pt[0], pt[1], 4.5, 0, Math.PI * 2)
                ctx.fill()
                if ((mode === 'map' && !['UK South', 'UK West', 'Japan West', 'Australia SE', 'South India', 'North Europe'].includes(pl.name)) || (mode === 'pairs' && i % 2 === 0)) text(ctx, pl.name, pt[0], pt[1] - 11, p.text, 9.5, 'center', 650)
              }
              ctx.globalAlpha = 1
            })
            mono(ctx, mode === 'map' ? '60+ regions worldwide: a sample of them, each a set of data centres in one area' : 'Region pairs: two regions in the same geography, usually 300+ miles apart, updated one at a time', w / 2, h - 12, p.muted, 10.5)
            return
          }
          if (mode === 'geo') {
            const half = (w - 40) / 2
            const regs: [string, number][] = [['West Europe (primary)', 20], ['North Europe (paired secondary)', 30 + half]]
            regs.forEach(([r, x], i) => {
              const down = regionDown && i === 0
              zone(ctx, p, x, 30, half - 10, h - 140, r, down ? p.bad : i === 0 ? p.accent : p.accent2, { bad: down })
              node(ctx, p, x + half / 2 - 5, 110, 'globe', i === 0 ? 'web app' : regionDown ? 'web app (promoted)' : 'standby web app', { w: 140, bad: down, dim: i === 1 && !regionDown })
              node(ctx, p, x + half / 2 - 5, 210, 'bucket', i === 0 ? 'storage (GRS)' : 'secondary copy', { w: 140, bad: down, color: i === 1 && regionDown ? p.good : undefined })
            })
            // async replication
            const repl = !regionDown || lt < 0.5
            if (repl) traffic(ctx, 20 + half / 2 + 65, 210, 30 + half + half / 2 - 75, 210, lt, p.accent2, 1.2, 0.5)
            mono(ctx, 'async replication (minutes behind)', w / 2, 188, p.muted, 10)
            // users
            const ux = w / 2
            const uy = h - 70
            icon(ctx, 'user', ux, uy, 22, p.warn)
            const target = regionDown && lt > 1.2 ? 30 + half + half / 2 - 5 : 20 + half / 2 - 5
            traffic(ctx, ux, uy - 14, target, 140, lt, regionDown ? p.good : p.accent, 1.5, 0.7)
            const rpo = 'RPO (data you may lose): the last few minutes not yet replicated'
            const rto = 'RTO (time to recover): how long until users are served again'
            text(ctx, regionDown ? (lt > 1.2 ? 'Failover done: traffic and data now come from North Europe.' : 'West Europe is down… failing over') : 'Normal: everything runs in West Europe; data is copied to its pair.', w / 2, h - 38, regionDown ? p.warn : p.muted, 11.5, 'center', 700)
            mono(ctx, `${rpo}   ·   ${rto}`, w / 2, h - 16, p.muted, 9.5)
            return
          }
          // availability zones in West Europe
          zone(ctx, p, 14, 22, w - 28, h - 56, 'Region: West Europe, three availability zones', p.accent)
          const zw = (w - 60) / 3
          const lbY = 64
          if (mode !== 'azs') {
            node(ctx, p, w / 2, lbY, 'lb', mode === 'zr' ? 'zone-redundant load balancer' : 'public IP', { w: 190, h: 50, color: p.accent2 })
          }
          for (let z = 0; z < 3; z++) {
            const x = 30 + z * zw
            const down = zoneDown && z === 0 && mode !== 'azs'
            const a = mode === 'azs' ? phase(lt, z * 0.4, z * 0.4 + 0.5) : 1
            ctx.globalAlpha = a
            zone(ctx, p, x, 110, zw - 14, h - 160, `Zone ${z + 1}${down ? ': outage' : ''}`, down ? p.bad : p.border, { bad: down })
            const dcs = 2
            for (let d = 0; d < dcs; d++) {
              icon(ctx, 'building', x + 20 + d * 26, 136, 18, down ? p.bad : p.muted)
            }
            if (mode === 'azs') {
              text(ctx, 'one or more data centres', x + (zw - 14) / 2, 180, p.muted, 10.5)
              text(ctx, 'independent power, cooling', x + (zw - 14) / 2, 198, p.muted, 10.5)
              text(ctx, 'and networking', x + (zw - 14) / 2, 216, p.muted, 10.5)
              mono(ctx, '< 2 ms round trip', x + (zw - 14) / 2, 260, p.accent2, 10.5)
            } else {
              const cx = x + (zw - 14) / 2
              const hasVm = mode === 'zr' || z === 0
              if (hasVm) {
                node(ctx, p, cx, 200, 'vm', mode === 'zr' ? `vm ${z + 1}` : 'the only VM', { w: 120, h: 56, bad: down })
                if (!down) traffic(ctx, w / 2, lbY + 25, cx, 172, lt + z * 0.3, p.accent2, 1.2, 0.7)
              }
              node(ctx, p, cx, 300, 'disk', mode === 'zr' ? 'ZRS copy' : z === 0 ? 'LRS disk' : '', { w: 110, h: 50, bad: down, dim: mode === 'zonal' && z > 0 })
            }
            ctx.globalAlpha = 1
          }
          if (mode === 'zonal') text(ctx, zoneDown ? 'Zone 1 is down, and so is the app: it lived in one zone only.' : 'A zonal VM is pinned to one zone.', w / 2, h - 16, zoneDown ? p.bad : p.muted, 12, 'center', 700)
          if (mode === 'zr') text(ctx, zoneDown ? 'Zone 1 is down, the app is still up: zones 2 and 3 carry the traffic.' : 'Zone-redundant: copies in every zone.', w / 2, h - 16, zoneDown ? p.good : p.muted, 12, 'center', 700)
        }}
      />
      {(mode === 'zonal' || mode === 'zr') && (
        <div className="border-t border-line px-4 py-3">
          <Toggle label="Zone 1 outage" checked={zoneDown} onChange={setZoneDown} />
        </div>
      )}
      {mode === 'geo' && (
        <div className="border-t border-line px-4 py-3">
          <Toggle label="West Europe region outage" checked={regionDown} onChange={(v) => { setRegionDown(v); clock.restart() }} />
        </div>
      )}
    </div>
  )
}
