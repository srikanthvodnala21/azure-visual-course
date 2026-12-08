import { useEffect, useState } from 'react'
import { Play, Trash2 } from 'lucide-react'
import { Canvas, rrect, text, mono, glowDot } from '../../kit/Canvas'
import { Toggle, Button, Segmented } from '../../kit/controls'
import { useStepClock, phase } from '../../kit/anim'
import type { SceneProps } from '../../kit/types'
import { node, zone, pathAt, icon, type Kind } from '../cloud'

const MODES = ['tree', 'request', 'template', 'whatif', 'policy', 'lifecycle'] as const

type T = { id: string; parent: string | null; kind: Kind; label: string; sub: string; level: number; x: number }
const TREE: T[] = [
  { id: 'root', parent: null, kind: 'building', label: 'Tenant root', sub: 'management group', level: 0, x: 3 },
  { id: 'corp', parent: 'root', kind: 'folder', label: 'Corp', sub: 'management group', level: 1, x: 3 },
  { id: 'prod', parent: 'corp', kind: 'key', label: 'Production', sub: 'subscription', level: 2, x: 1.5 },
  { id: 'dev', parent: 'corp', kind: 'key', label: 'Development', sub: 'subscription', level: 2, x: 5 },
  { id: 'rgweb', parent: 'prod', kind: 'project', label: 'rg-web-prod', sub: 'resource group', level: 3, x: 0.6 },
  { id: 'rgdata', parent: 'prod', kind: 'project', label: 'rg-data-prod', sub: 'resource group', level: 3, x: 2.6 },
  { id: 'rgdev', parent: 'dev', kind: 'project', label: 'rg-web-dev', sub: 'resource group', level: 3, x: 5 },
  { id: 'app', parent: 'rgweb', kind: 'globe', label: 'web app', sub: '', level: 4, x: 0 },
  { id: 'vm', parent: 'rgweb', kind: 'vm', label: 'vm-api', sub: '', level: 4, x: 1.1 },
  { id: 'sql', parent: 'rgdata', kind: 'db', label: 'sql-db', sub: '', level: 4, x: 2.2 },
  { id: 'st', parent: 'rgdata', kind: 'bucket', label: 'storage', sub: '', level: 4, x: 3.2 },
  { id: 'devapp', parent: 'rgdev', kind: 'globe', label: 'web app', sub: '', level: 4, x: 4.5 },
  { id: 'devvm', parent: 'rgdev', kind: 'vm', label: 'test vm', sub: '', level: 4, x: 5.6 },
]

const BICEP = [
  "param location string = 'westeurope'",
  '',
  "resource plan 'Microsoft.Web/serverfarms@2023-12-01' = {",
  "  name: 'plan-web'",
  '  location: location',
  "  sku: { name: '__SKU__' }",
  '}',
  '',
  "resource web 'Microsoft.Web/sites@2023-12-01' = {",
  "  name: 'app-shop-prod'",
  '  location: location',
  '  properties: { serverFarmId: plan.id }',
  '}',
]
const STORAGE_LINES = ['', "resource st 'Microsoft.Storage/storageAccounts@2023-05-01' = {", "  name: 'stshopprod'", '  location: location', "  sku: { name: 'Standard_ZRS' }", "  kind: 'StorageV2'", '}']

export default function Arm({ step }: SceneProps) {
  const clock = useStepClock(step)
  const mode = MODES[step] ?? 'tree'
  const [bigSku, setBigSku] = useState(false)
  const [addSt, setAddSt] = useState(false)
  const [deployed, setDeployed] = useState(false)
  const [region, setRegion] = useState<'westeurope' | 'brazilsouth'>('westeurope')
  const [lock, setLock] = useState(false)
  const [deleted, setDeleted] = useState(false)
  useEffect(() => {
    setBigSku(mode === 'whatif')
    setAddSt(mode === 'whatif')
    setDeployed(false)
    setRegion(mode === 'policy' ? 'brazilsouth' : 'westeurope')
    setLock(false)
    setDeleted(false)
    if (mode !== 'lifecycle') return
    const id = setTimeout(() => { setDeleted(true); clock.restart() }, 2500)
    return () => clearTimeout(id)
  }, [mode])

  return (
    <div>
      <Canvas
        height={430}
        deps={[mode, bigSku, addSt, deployed, region, lock, deleted]}
        label="Azure Resource Manager: the management hierarchy, the request pipeline and declarative templates"
        draw={({ ctx, w, h, t, p }) => {
          const lt = clock.local(t)
          if (mode === 'tree' || mode === 'lifecycle') {
            const ys = [34, 100, 172, 256, 344]
            const X = (x: number) => 60 + (x / 6) * (w - 120)
            const byId = (id: string) => TREE.find((n) => n.id === id)!
            const gone = (n: T): boolean => deleted && !lock && (n.id === 'rgdev' || n.parent === 'rgdev')
            const delF = mode === 'lifecycle' && deleted && !lock ? phase(lt, 0, 1.5) : 0
            TREE.forEach((n) => {
              if (!n.parent) return
              const a = mode === 'tree' ? phase(lt, n.level * 0.45, n.level * 0.45 + 0.5) : 1
              const par = byId(n.parent)
              ctx.globalAlpha = a * (gone(n) ? 1 - delF : 1)
              ctx.strokeStyle = p.border
              ctx.lineWidth = 1.2
              ctx.beginPath()
              ctx.moveTo(X(par.x), ys[par.level] + 22)
              ctx.bezierCurveTo(X(par.x), (ys[par.level] + ys[n.level]) / 2, X(n.x), (ys[par.level] + ys[n.level]) / 2, X(n.x), ys[n.level] - 22)
              ctx.stroke()
              ctx.globalAlpha = 1
            })
            TREE.forEach((n) => {
              const a = mode === 'tree' ? phase(lt, n.level * 0.45, n.level * 0.45 + 0.5) : 1
              if (a <= 0) return
              ctx.globalAlpha = a * (gone(n) ? 1 - delF : 1)
              const color = n.level < 2 ? p.accent2 : n.level === 2 ? p.warn : n.level === 3 ? p.accent : p.muted
              node(ctx, p, X(n.x), ys[n.level], n.kind, n.label, { w: n.level === 4 ? 78 : 112, h: n.level === 4 ? 46 : 50, sub: n.sub || undefined, color })
              if (mode === 'lifecycle' && n.id === 'rgdev' && lock) {
                icon(ctx, 'lock', X(n.x) + 62, ys[n.level] - 20, 16, p.bad)
                text(ctx, 'CanNotDelete lock', X(n.x) + 62, ys[n.level] - 38, p.bad, 9.5, 'center', 700)
              }
              ctx.globalAlpha = 1
            })
            if (mode === 'tree') {
              const legend: [string, string][] = [['management groups: policy and access for many subscriptions', p.accent2], ['subscriptions: billing and quota boundary', p.warn], ['resource groups: a lifecycle container', p.accent]]
              legend.forEach(([s, c], i) => text(ctx, s, 14, h - 52 + i * 16, c, 10.5, 'left', 650))
            } else {
              const msg = !deleted ? 'Deleting a resource group deletes everything inside it.' : lock ? 'Blocked: a delete lock protects the resource group and everything in it.' : 'rg-web-dev and all of its resources are gone, in one operation.'
              text(ctx, msg, w / 2, h - 16, deleted ? (lock ? p.bad : p.good) : p.muted, 12, 'center', 700)
            }
            return
          }
          if (mode === 'request') {
            const clients: [string, Kind][] = [['Portal', 'globe'], ['Azure CLI', 'cpu'], ['Bicep / ARM template', 'project'], ['REST API / SDK', 'gear']]
            const armX = w * 0.38
            const cy = h / 2 - 10
            clients.forEach(([c, k], i) => {
              const y = 60 + i * 90
              node(ctx, p, 80, y, k, c, { w: 130, h: 54, color: p.muted })
            })
            ctx.fillStyle = p.surface
            ctx.strokeStyle = p.accent
            ctx.lineWidth = 2
            rrect(ctx, armX - 90, 40, 180, h - 90, 14)
            ctx.fill()
            ctx.stroke()
            text(ctx, 'Azure Resource Manager', armX, 60, p.text, 12.5, 'center', 800)
            const checks = ['1. authenticate (Entra ID token)', '2. authorize (RBAC role at scope)', '3. Azure Policy (allowed?)', '4. route to resource provider']
            const cyc = 6
            const c = lt % cyc
            checks.forEach((s, i) => {
              const y = 100 + i * 64
              const on = c > 1 + i * 0.8
              ctx.fillStyle = on ? p.good : p.surface2
              ctx.globalAlpha = on ? 0.9 : 1
              rrect(ctx, armX - 80, y, 160, 40, 8)
              ctx.fill()
              ctx.globalAlpha = 1
              text(ctx, s, armX, y + 20, on ? '#fff' : p.muted, 10, 'center', 650)
            })
            const provs: [string, Kind][] = [['Microsoft.Compute', 'vm'], ['Microsoft.Storage', 'bucket'], ['Microsoft.Network', 'globe'], ['Microsoft.Web', 'fn']]
            provs.forEach(([pr, k], i) => {
              const y = 60 + i * 90
              node(ctx, p, w - 100, y, k, pr, { w: 150, h: 54, color: i === 0 ? p.accent2 : p.muted, glow: i === 0 && c > 4.4 })
            })
            // the request dot
            const path: [number, number][] = [[145, 150], [armX - 90, cy], [armX, cy], [armX + 90, cy], [w - 175, 60]]
            const f = c < 1 ? c / 1 * 0.25 : c < 4.2 ? 0.25 + ((c - 1) / 3.2) * 0.5 : Math.min(1, 0.75 + (c - 4.2) * 0.5)
            const [x, y] = pathAt(path, f)
            glowDot(ctx, x, y, 5, p.warn)
            mono(ctx, 'PUT /subscriptions/…/resourceGroups/rg-web-prod/providers/Microsoft.Compute/virtualMachines/vm-api', w / 2, h - 18, p.muted, 9.5)
            return
          }
          if (mode === 'template' || mode === 'whatif') {
            const lines = BICEP.map((l) => l.replace('__SKU__', bigSku ? 'P1v3' : 'B1')).concat(addSt ? STORAGE_LINES : [])
            const cw = w * 0.5
            ctx.fillStyle = p.dark ? '#0b0f1a' : '#f3f5fa'
            rrect(ctx, 14, 14, cw, h - 28, 10)
            ctx.fill()
            text(ctx, 'main.bicep', 28, 30, p.muted, 10.5, 'left', 700)
            lines.forEach((l, i) => {
              const changed = mode === 'whatif' && ((bigSku && l.includes('P1v3')) || (addSt && i >= BICEP.length))
              if (changed) {
                ctx.fillStyle = l.includes('P1v3') ? 'rgba(245,158,11,0.18)' : 'rgba(34,197,94,0.16)'
                ctx.fillRect(16, 46 + i * 15.5 - 8, cw - 4, 15)
              }
              mono(ctx, l, 28, 46 + i * 15.5, l.startsWith('resource') ? p.accent : l.startsWith('param') ? p.accent2 : p.text, 10, 'left')
            })
            const rx = cw + 40
            const rw = w - rx - 14
            zone(ctx, p, rx, 30, rw, h - 70, 'rg-web-prod (what exists in Azure)', p.accent)
            const show = mode === 'template' ? phase(lt, 0.5, 2.5) : 1
            const items: [string, Kind, string][] = [['plan-web', 'cpu', bigSku && (deployed || mode === 'template') ? 'P1v3' : 'B1'], ['app-shop-prod', 'globe', '']]
            if (addSt && deployed) items.push(['stshopprod', 'bucket', 'ZRS'])
            items.forEach(([n, k, sub], i) => {
              const a = mode === 'template' ? phase(show, i * 0.4, i * 0.4 + 0.5) : 1
              ctx.globalAlpha = a
              node(ctx, p, rx + rw / 2, 90 + i * 90, k, n, { w: 150, h: 60, sub: sub ? `SKU ${sub}` : undefined, glow: deployed && i === 2 })
              ctx.globalAlpha = 1
            })
            if (mode === 'whatif') {
              const y0 = h - 132
              ctx.fillStyle = p.surface2
              rrect(ctx, rx + 10, y0, rw - 20, 92, 8)
              ctx.fill()
              text(ctx, deployed ? 'deployment succeeded' : 'what-if (preview before deploying)', rx + 22, y0 + 16, deployed ? p.good : p.text, 11, 'left', 700)
              const ops: [string, string][] = [[bigSku ? '~ modify  plan-web  sku: B1 → P1v3' : '= nochange  plan-web', bigSku ? p.warn : p.muted], ['= nochange  app-shop-prod', p.muted], [addSt ? '+ create  stshopprod' : '', p.good]]
              ops.forEach(([s, c], i) => mono(ctx, s, rx + 22, y0 + 38 + i * 17, c, 10.5, 'left'))
            } else mono(ctx, 'You describe WHAT you want; Resource Manager works out HOW.', rx + rw / 2, h - 18, p.muted, 10.5)
            return
          }
          // policy
          const cy = h / 2 - 20
          node(ctx, p, 80, cy, 'project', 'deployment', { w: 120, sub: `location: ${region}` })
          ctx.fillStyle = p.surface
          ctx.strokeStyle = p.accent2
          ctx.lineWidth = 2
          rrect(ctx, w * 0.32, 40, w * 0.32, h - 110, 12)
          ctx.fill()
          ctx.stroke()
          icon(ctx, 'shield', w * 0.32 + 24, 62, 18, p.accent2)
          text(ctx, 'Azure Policy (assigned on Corp)', w * 0.32 + 42, 62, p.text, 12, 'left', 700)
          const rules: [string, boolean][] = [['Allowed locations: westeurope, northeurope', region === 'westeurope'], ['Require tag “costCenter”', true], ['Storage must use HTTPS only', true]]
          rules.forEach(([r, ok], i) => {
            const y = 96 + i * 52
            const on = lt > 0.6 + i * 0.6
            ctx.fillStyle = !on ? p.surface2 : ok ? 'rgba(34,197,94,0.18)' : 'rgba(239,68,68,0.2)'
            rrect(ctx, w * 0.32 + 14, y, w * 0.32 - 28, 40, 8)
            ctx.fill()
            text(ctx, r, w * 0.32 + 26, y + 20, p.text, 10.5, 'left', 600)
            if (on) text(ctx, ok ? '✓' : '✗', w * 0.64 - 28, y + 20, ok ? p.good : p.bad, 15, 'center', 800)
          })
          const denied = region !== 'westeurope'
          const done = lt > 2.6
          if (done) {
            if (denied) {
              node(ctx, p, w - 110, cy, 'vm', 'not created', { w: 140, bad: true, sub: 'RequestDisallowedByPolicy' })
            } else node(ctx, p, w - 110, cy, 'vm', 'vm-api', { w: 140, color: p.good, glow: true, sub: 'created in westeurope' })
          }
          const f = Math.min(1, lt / 2.6)
          glowDot(ctx, 140 + (w * 0.32 - 140) * Math.min(1, f * 2), cy, 5, p.warn)
          text(ctx, 'Policies are guardrails: they apply to everyone, even subscription Owners.', w / 2, h - 18, p.muted, 11)
        }}
      />
      {mode === 'whatif' && (
        <div className="flex flex-wrap items-center gap-5 border-t border-line px-4 py-3">
          <Toggle label="Change plan SKU B1 → P1v3" checked={bigSku} onChange={(v) => { setBigSku(v); setDeployed(false) }} />
          <Toggle label="Add a storage account" checked={addSt} onChange={(v) => { setAddSt(v); setDeployed(false) }} />
          <Button onClick={() => setDeployed(true)}><Play size={14} /> Deploy</Button>
        </div>
      )}
      {mode === 'policy' && (
        <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3">
          <span className="text-sm text-muted">Deploy to</span>
          <Segmented options={[{ value: 'westeurope', label: 'westeurope' }, { value: 'brazilsouth', label: 'brazilsouth' }]} value={region} onChange={(v) => { setRegion(v); clock.restart() }} />
        </div>
      )}
      {mode === 'lifecycle' && (
        <div className="flex flex-wrap items-center gap-5 border-t border-line px-4 py-3">
          <Toggle label="Delete lock on rg-web-dev" checked={lock} onChange={(v) => { setLock(v); setDeleted(false) }} />
          <Button onClick={() => { setDeleted(true); clock.restart() }}><Trash2 size={14} /> Delete rg-web-dev</Button>
        </div>
      )}
    </div>
  )
}
