import { useEffect, useState } from 'react'
import { Canvas, rrect, text, mono, glowDot } from '../../kit/Canvas'
import { Segmented, Toggle } from '../../kit/controls'
import { useStepClock, phase } from '../../kit/anim'
import type { SceneProps } from '../../kit/types'
import { node, zone, traffic, pathAt, icon } from '../cloud'

const MODES = ['vnet', 'nsg', 'priority', 'peering', 'private', 'lbs'] as const
type Rule = { pri: number; name: string; port: string; src: string; action: 'Allow' | 'Deny'; dflt?: boolean }
const BASE: Rule[] = [
  { pri: 100, name: 'Allow-HTTPS', port: '443', src: 'Internet', action: 'Allow' },
  { pri: 200, name: 'Allow-SSH-office', port: '22', src: '203.0.113.0/24', action: 'Allow' },
  { pri: 300, name: 'Deny-SSH-all', port: '22', src: 'Any', action: 'Deny' },
  { pri: 65000, name: 'AllowVnetInBound', port: 'Any', src: 'VirtualNetwork', action: 'Allow', dflt: true },
  { pri: 65001, name: 'AllowAzureLoadBalancerInBound', port: 'Any', src: 'AzureLoadBalancer', action: 'Allow', dflt: true },
  { pri: 65500, name: 'DenyAllInBound', port: 'Any', src: 'Any', action: 'Deny', dflt: true },
]
type Pkt = { id: string; label: string; src: string; ip: string; port: string }
const PACKETS: Pkt[] = [
  { id: 'web', label: 'HTTPS from a customer', src: 'Internet', ip: '198.51.100.20', port: '443' },
  { id: 'office', label: 'SSH from the office', src: 'Internet', ip: '203.0.113.7', port: '22' },
  { id: 'bot', label: 'SSH from a scanner', src: 'Internet', ip: '45.13.0.9', port: '22' },
  { id: 'rdp', label: 'RDP from the internet', src: 'Internet', ip: '45.13.0.9', port: '3389' },
  { id: 'app', label: 'SQL from the app subnet', src: 'VirtualNetwork', ip: '10.0.2.4', port: '1433' },
]
const matches = (r: Rule, k: Pkt) => {
  const portOk = r.port === 'Any' || r.port === k.port
  const srcOk = r.src === 'Any' || r.src === k.src || (r.src === '203.0.113.0/24' && k.ip.startsWith('203.0.113.'))
  return portOk && srcOk
}

export default function Nsg({ step }: SceneProps) {
  const clock = useStepClock(step)
  const mode = MODES[step] ?? 'vnet'
  const [pkt, setPkt] = useState('office')
  const [swap, setSwap] = useState(false)
  const [publicOff, setPublicOff] = useState(true)
  useEffect(() => {
    setPkt(mode === 'priority' ? 'office' : 'web')
    setSwap(mode === 'priority')
    setPublicOff(true)
  }, [mode])
  const rules = BASE.map((r) => (swap && r.pri === 200 ? { ...r, pri: 300 } : swap && r.pri === 300 ? { ...r, pri: 200 } : r)).sort((a, b) => a.pri - b.pri)
  const k = PACKETS.find((x) => x.id === pkt) ?? PACKETS[0]
  const hit = rules.findIndex((r) => matches(r, k))

  return (
    <div>
      <Canvas
        height={430}
        deps={[mode, pkt, swap, publicOff]}
        label="An Azure virtual network with subnets, network security group rules evaluated by priority, hub-and-spoke peering and private endpoints"
        draw={({ ctx, w, h, t, p }) => {
          const lt = clock.local(t)
          if (mode === 'vnet') {
            zone(ctx, p, 20, 30, w - 40, h - 70, 'VNet “vnet-shop” 10.0.0.0/16 in West Europe (a VNet lives in one region)', p.accent, { dashed: false })
            const subs: [string, string, string[]][] = [['snet-web', '10.0.1.0/24', ['10.0.1.4', '10.0.1.5']], ['snet-app', '10.0.2.0/24', ['10.0.2.4', '10.0.2.5']], ['snet-data', '10.0.3.0/24', ['10.0.3.4']]]
            const sw = (w - 80) / 3
            subs.forEach(([n, cidr, ips], i) => {
              const a = phase(lt, i * 0.5, i * 0.5 + 0.5)
              ctx.globalAlpha = a
              const x = 34 + i * (sw + 6)
              zone(ctx, p, x, 70, sw, h - 140, `${n}  ${cidr}`, p.accent2)
              ips.forEach((ip, j) => node(ctx, p, x + sw / 2, 140 + j * 100, i === 2 ? 'db' : 'vm', i === 2 ? 'sql-vm' : `${n.slice(5)}-${j + 1}`, { w: 130, h: 60, sub: ip }))
              ctx.globalAlpha = 1
            })
            if (lt > 1.8) {
              traffic(ctx, 34 + sw / 2 + 65, 140, 34 + sw + 6 + sw / 2 - 65, 140, lt, p.accent2, 1.2, 0.6)
              traffic(ctx, 34 + 2 * (sw + 6) - sw / 2 + 65, 240, 34 + 2 * (sw + 6) + sw / 2 - 65, 140, lt, p.accent2, 1.2, 0.6)
            }
            mono(ctx, '65,536 private addresses carved into subnets; Azure reserves 5 addresses in every subnet', w / 2, h - 14, p.muted, 10.5)
            return
          }
          if (mode === 'nsg' || mode === 'priority') {
            const tx = w * 0.36
            const rowH = 40
            const top = 54
            text(ctx, 'NSG on snet-web: inbound rules, checked from the lowest priority number up', tx, 26, p.text, 11.5, 'left', 700)
            const scan = Math.min(hit, Math.floor(lt / 0.55))
            rules.forEach((r, i) => {
              const y = top + i * rowH
              const isHit = i === hit && lt / 0.55 >= hit
              const scanned = i < scan || isHit
              ctx.fillStyle = isHit ? (r.action === 'Allow' ? 'rgba(34,197,94,0.22)' : 'rgba(239,68,68,0.22)') : scanned ? p.surface2 : p.surface
              ctx.strokeStyle = isHit ? (r.action === 'Allow' ? p.good : p.bad) : p.border
              ctx.lineWidth = isHit ? 2 : 1
              rrect(ctx, tx, y, w - tx - 16, rowH - 6, 7)
              ctx.fill()
              ctx.stroke()
              mono(ctx, String(r.pri), tx + 12, y + 17, r.dflt ? p.muted : p.text, 10.5, 'left')
              text(ctx, r.name, tx + 66, y + 17, r.dflt ? p.muted : p.text, 10.5, 'left', 650)
              mono(ctx, `port ${r.port}`, tx + 300, y + 17, p.muted, 10, 'left')
              mono(ctx, `from ${r.src}`, tx + 380, y + 17, p.muted, 10, 'left')
              text(ctx, r.action, w - 30, y + 17, r.action === 'Allow' ? p.good : p.bad, 11, 'right', 800)
              if (i < scan) text(ctx, 'no match', tx - 8, y + 17, p.muted, 9.5, 'right')
            })
            // the packet
            const r = rules[hit]
            const decided = lt / 0.55 >= hit + 0.5
            const py = top + Math.min(hit, lt / 0.55) * rowH + 17
            node(ctx, p, 80, 90, k.src === 'Internet' ? 'globe' : 'vm', k.label, { w: 150, h: 60, sub: `${k.ip} → port ${k.port}`, color: p.warn })
            glowDot(ctx, tx - 70, py, 6, decided ? (r.action === 'Allow' ? p.good : p.bad) : p.warn)
            if (decided) {
              text(ctx, `${r.action === 'Allow' ? 'ALLOWED' : 'DENIED'} by rule ${r.pri}`, 14, 180, r.action === 'Allow' ? p.good : p.bad, 13, 'left', 800)
              text(ctx, `(${r.name})`, 14, 198, r.action === 'Allow' ? p.good : p.bad, 10.5, 'left', 650)
              text(ctx, 'evaluation stops at the first match', 14, 218, p.muted, 10, 'left')
            }
            if (mode === 'priority') {
              text(ctx, swap ? 'Deny-SSH-all now has priority 200: it matches first, so even the office is blocked.' : 'Allow-SSH-office (200) is checked before Deny-SSH-all (300).', w / 2, h - 16, swap ? p.bad : p.muted, 11.5, 'center', 700)
            }
            return
          }
          if (mode === 'peering') {
            const hub = { x: w / 2 - 130, y: 40, w: 260, h: 150 }
            zone(ctx, p, hub.x, hub.y, hub.w, hub.h, 'hub VNet 10.0.0.0/16', p.accent2, { dashed: false })
            node(ctx, p, hub.x + 70, hub.y + 80, 'shield', 'Azure Firewall', { w: 110, h: 64, color: p.accent2 })
            node(ctx, p, hub.x + 190, hub.y + 80, 'lock', 'VPN gateway', { w: 100, h: 64, color: p.accent2 })
            const spokes: [string, string, number][] = [['spoke-web 10.1.0.0/16', 'vm', 60], ['spoke-data 10.2.0.0/16', 'db', w - 260]]
            spokes.forEach(([n, k2, x]) => {
              zone(ctx, p, x, 260, 200, 110, n, p.accent, { dashed: false })
              node(ctx, p, x + 100, 316, k2 as 'vm', k2 === 'vm' ? 'web-vm' : 'sql-vm', { w: 110, h: 56 })
              ctx.strokeStyle = p.accent
              ctx.setLineDash([6, 4])
              ctx.lineWidth = 2
              ctx.beginPath()
              ctx.moveTo(x + 100, 260)
              ctx.lineTo(w / 2, hub.y + hub.h)
              ctx.stroke()
              ctx.setLineDash([])
              text(ctx, 'peering', (x + 100 + w / 2) / 2 + (x < w / 2 ? -26 : 26), (260 + hub.y + hub.h) / 2, p.accent, 10, 'center', 650)
            })
            node(ctx, p, w - 70, 110, 'building', 'on-premises', { w: 110, h: 60, color: p.muted })
            traffic(ctx, hub.x + 240, hub.y + 80, w - 126, 110, lt, p.muted, 1, 0.6)
            // spoke-to-spoke via the firewall
            const path: [number, number][] = [[160, 290], [hub.x + 70, hub.y + 112], [hub.x + 70, hub.y + 112], [w - 160, 290]]
            const f = (lt * 0.35) % 1
            const [x, y] = pathAt(path, f)
            glowDot(ctx, x, y, 5, p.warn)
            text(ctx, 'spoke → spoke traffic is routed through the hub firewall (user-defined route)', w / 2, h - 34, p.warn, 11, 'center', 700)
            mono(ctx, 'Peering is not transitive: spokes cannot reach each other unless you route through the hub.', w / 2, h - 14, p.muted, 10)
            return
          }
          if (mode === 'private') {
            zone(ctx, p, 20, 40, w * 0.55, h - 100, 'VNet: snet-app', p.accent, { dashed: false })
            node(ctx, p, 120, 150, 'vm', 'app-vm', { w: 120, sub: '10.0.2.4' })
            node(ctx, p, w * 0.45, 150, 'globe', 'private endpoint', { w: 140, sub: '10.0.2.10', color: p.accent2 })
            node(ctx, p, w - 110, 150, 'bucket', 'storage account', { w: 140, sub: 'stshopdata', color: p.accent2 })
            traffic(ctx, 180, 150, w * 0.45 - 72, 150, lt, p.good, 1.4, 0.7)
            traffic(ctx, w * 0.45 + 72, 150, w - 182, 150, lt, p.good, 1.4, 0.7)
            mono(ctx, 'stshopdata.blob.core.windows.net → 10.0.2.10 (private DNS)', w * 0.3, 214, p.good, 10.5)
            node(ctx, p, w - 110, h - 110, 'globe', 'internet attacker', { w: 140, color: p.bad })
            const c = (lt * 0.6) % 1
            const yy = h - 140 - (h - 140 - 190) * Math.min(1, c * 1.6)
            glowDot(ctx, w - 110, yy, 5, p.bad)
            if (publicOff && c > 0.6) text(ctx, 'public network access disabled ✗', w - 110, 200, p.bad, 10.5, 'center', 800)
            text(ctx, publicOff ? 'The storage account only accepts traffic through the private endpoint inside your VNet.' : 'Public endpoint still open: anyone with a key or token could reach it from the internet.', w / 2, h - 16, publicOff ? p.good : p.warn, 11.5, 'center', 700)
            return
          }
          // load balancing options
          const opts: [string, string, string, string][] = [
            ['Azure Load Balancer', 'Layer 4 (TCP/UDP)', 'regional', 'spread connections across VMs'],
            ['Application Gateway (+ WAF)', 'Layer 7 (HTTP)', 'regional', 'path routing, TLS, web firewall'],
            ['Front Door (+ WAF)', 'Layer 7 (HTTP)', 'global', 'edge entry, caching, fast failover'],
            ['Traffic Manager', 'DNS', 'global', 'route by geography or health via DNS'],
          ]
          const y0 = 220
          node(ctx, p, 70, 100, 'user', 'users worldwide', { w: 120, color: p.muted })
          node(ctx, p, w * 0.33, 100, 'globe', 'Front Door', { w: 120, color: p.accent2, sub: 'global edge' })
          node(ctx, p, w * 0.58, 100, 'shield', 'App Gateway + WAF', { w: 150, color: p.accent, sub: 'West Europe' })
          node(ctx, p, w - 80, 70, 'vm', 'web-1', { w: 90, h: 50 })
          node(ctx, p, w - 80, 135, 'vm', 'web-2', { w: 90, h: 50 })
          traffic(ctx, 130, 100, w * 0.33 - 60, 100, lt, p.accent, 2, 0.8)
          traffic(ctx, w * 0.33 + 60, 100, w * 0.58 - 75, 100, lt, p.accent2, 1.6, 0.8)
          traffic(ctx, w * 0.58 + 75, 100, w - 125, 70, lt, p.accent, 1, 0.7)
          traffic(ctx, w * 0.58 + 75, 100, w - 125, 135, lt + 0.3, p.accent, 1, 0.7)
          opts.forEach((o, i) => {
            const y = y0 + i * 44
            ctx.fillStyle = p.surface2
            rrect(ctx, 20, y, w - 40, 38, 8)
            ctx.fill()
            text(ctx, o[0], 34, y + 19, p.text, 11.5, 'left', 800)
            mono(ctx, o[1], w * 0.34, y + 19, p.accent2, 10.5, 'left')
            mono(ctx, o[2], w * 0.5, y + 19, o[2] === 'global' ? p.good : p.muted, 10.5, 'left')
            text(ctx, o[3], w - 34, y + 19, p.muted, 10.5, 'right')
          })
          icon(ctx, 'lb', w - 30, 20, 14, p.muted)
        }}
      />
      {(mode === 'nsg' || mode === 'priority') && (
        <div className="flex flex-wrap items-center gap-4 border-t border-line px-4 py-3">
          <Segmented size="sm" label="Test packet" options={PACKETS.map((x) => ({ value: x.id, label: x.label }))} value={pkt} onChange={(v) => { setPkt(v); clock.restart() }} />
          <Toggle label="Swap priorities of rules 200 and 300" checked={swap} onChange={(v) => { setSwap(v); clock.restart() }} />
        </div>
      )}
      {mode === 'private' && (
        <div className="border-t border-line px-4 py-3">
          <Toggle label="Disable public network access" checked={publicOff} onChange={setPublicOff} />
        </div>
      )}
    </div>
  )
}
